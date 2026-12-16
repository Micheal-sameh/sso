<?php

namespace App\Providers;

use App\Enums\OAuthScope;
use App\Http\Controllers\OAuth\AuthorizationController;
use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Http\Responses\PasskeyLoginResponse as PasskeyLoginResponseImpl;
use App\Listeners\AuditPasskeyActivity;
use App\Models\Token;
use App\Passkeys\VerifyActivePasskey;
use Illuminate\Auth\Events\Login;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Contracts\Auth\StatefulGuard;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\ValidationException;
use Laravel\Passkeys\Actions\VerifyPasskey;
use Laravel\Passkeys\Contracts\PasskeyLoginResponse;
use Laravel\Passkeys\Contracts\PasskeyUser;
use Laravel\Passkeys\Events\PasskeyDeleted;
use Laravel\Passkeys\Events\PasskeyRegistered;
use Laravel\Passkeys\Events\PasskeyVerified;
use Laravel\Passkeys\Passkeys;
use Laravel\Passport\Contracts\AuthorizationViewResponse;
use Laravel\Passport\Http\Controllers\AccessTokenController;
use Laravel\Passport\Http\Responses\SimpleViewResponse;
use Laravel\Passport\Passport;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        Passport::ignoreRoutes();

        $this->app->when(AuthorizationController::class)
            ->needs(StatefulGuard::class)
            ->give(fn () => Auth::guard(config('passport.guard', null)));

        // Our AuthorizationController always resolves its own Inertia consent
        // screen or auto-approves; this satisfies the method-injected contract
        // without ever being invoked.
        $this->app->singleton(AuthorizationViewResponse::class, fn () => new SimpleViewResponse(
            fn () => response('', 204),
        ));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // nginx/Cloudflare terminate TLS and proxy plain HTTP to this app,
        // so without this, route()/url()/asset() generate http:// links
        // that the browser blocks as mixed content on the https:// page.
        if ($this->app->isProduction()) {
            URL::forceScheme('https');
        }

        Model::preventLazyLoading(! app()->isProduction());

        // Record when each web session signs in (password, MFA, remember-me
        // cookie, account switch), so EnsureSessionIsCurrent can end sessions
        // that predate a credential revocation.
        Event::listen(Login::class, function (Login $event): void {
            if ($event->guard === 'web' && request()->hasSession()) {
                request()->session()->put(EnsureSessionIsCurrent::SIGNED_IN_AT, microtime(true));
            }
        });

        // Passkey sign-in: same account rules as the password flow, and our own
        // response (MFA marker, account switcher, back to the OAuth request).
        Passkeys::authorizeLoginUsing(function (Request $request, ?PasskeyUser $user): bool {
            // A passkey whose owner was soft-deleted resolves to no user.
            if ($user === null || ! $user->is_active) {
                throw ValidationException::withMessages(['credential' => [__('messages.account_inactive')]]);
            }

            return true;
        });
        $this->app->bind(VerifyPasskey::class, VerifyActivePasskey::class);
        $this->app->singleton(PasskeyLoginResponse::class, PasskeyLoginResponseImpl::class);

        // Passkey endpoints. A guessed passkey is worthless (it needs a signature from the
        // device), so this only guards against floods; it is generous because many people
        // often share one public IP (church Wi-Fi, mobile carrier NAT).
        RateLimiter::for('passkeys', fn (Request $request) => Limit::perMinute(60)
            ->by($request->user()?->getAuthIdentifier() ?: 'passkey-ip:'.$request->ip()));

        // Password re-entry before adding a passkey: guessing is the attack, so keep it tight, per account.
        RateLimiter::for('passkey-confirm', fn (Request $request) => Limit::perMinute(5)
            ->by('passkey-confirm:'.($request->user()?->getAuthIdentifier() ?: $request->ip())));

        foreach ([PasskeyRegistered::class, PasskeyVerified::class, PasskeyDeleted::class] as $passkeyEvent) {
            Event::listen($passkeyEvent, AuditPasskeyActivity::class);
        }

        // 30 requests/second per authenticated user, falling back to per-IP
        // for unauthenticated requests.
        RateLimiter::for('per-second', function (Request $request) {
            return Limit::perSecond(30)->by($request->user()?->getAuthIdentifier() ?: $request->ip());
        });

        // Per-account brute-force protection is the progressive lockout in
        // LoginAttemptLimiter; this is only a coarse per-IP flood guard.
        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(30)->by('login-ip:'.$request->ip());
        });

        RateLimiter::for('mfa', function (Request $request) {
            $subject = match (true) {
                $request->hasSession() && $request->session()->has('mfa_user_id') => 'u'.$request->session()->get('mfa_user_id'),
                $request->user() !== null => 'a'.$request->user()->getAuthIdentifier(),
                $request->filled('mfa_token') => 't'.hash('sha256', (string) $request->input('mfa_token')),
                default => 'ip'.$request->ip(),
            };

            return [
                Limit::perMinute(5)->by('mfa:'.$subject),
                Limit::perMinute(20)->by('mfa-ip:'.$request->ip()),
            ];
        });

        RateLimiter::for('sensitive', function (Request $request) {
            return Limit::perMinute(5)->by('sensitive:'.$request->ip());
        });

        Route::post('/oauth/token', [AccessTokenController::class, 'issueToken'])
            ->middleware('throttle:per-second')
            ->name('passport.token');

        Passport::tokensExpireIn(now()->addMinutes(config('passport.access_token_ttl_minutes')));
        Passport::refreshTokensExpireIn(now()->addDays(30));
        Passport::personalAccessTokensExpireIn(now()->addMonths(6));

        Passport::tokensCan([
            OAuthScope::OpenId->value => OAuthScope::OpenId->description(),
            OAuthScope::Profile->value => OAuthScope::Profile->description(),
            OAuthScope::Email->value => OAuthScope::Email->description(),
            OAuthScope::Membership->value => OAuthScope::Membership->description(),
        ]);

        Passport::setDefaultScope([
            OAuthScope::OpenId->value,
            OAuthScope::Profile->value,
            OAuthScope::Email->value,
        ]);

        // Opt-in (OAUTH_IMPLICIT_GRANT=true); needed only for legacy OAuth
        // consumers (e.g. Odoo's built-in auth_oauth module).
        if (config('passport.implicit_grant')) {
            Passport::enableImplicitGrant();
        }

        // Passport's own Token::user() throws when eager-loaded (see
        // App\Models\Token for why); use our override everywhere.
        Passport::useTokenModel(Token::class);
    }
}
