<?php

use App\Exceptions\Auth\AuthenticationException;
use App\Exceptions\Auth\InvalidMfaCodeException;
use App\Exceptions\Auth\MfaNotEnabledException;
use App\Exceptions\Auth\OAuthClientException;
use App\Exceptions\Auth\PasswordResetException;
use App\Exceptions\Auth\StageInUseException;
use App\Exceptions\Auth\UserNotFoundException;
use App\Exceptions\Family\DuplicateFamilyRoleException;
use App\Http\Middleware\EnsureCanAccessDashboard;
use App\Http\Middleware\EnsureFirstPartyToken;
use App\Http\Middleware\EnsureMfaEnabled;
use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\HideServerFingerprint;
use App\Http\Middleware\MfaPending;
use App\Http\Middleware\RestrictByHost;
use App\Http\Middleware\SecurityHeaders;
use App\Http\Middleware\SetLocale;
use App\Http\Middleware\SuperAdmin;
use App\Http\Middleware\TrustProxies;
use App\Policies\FlashDenial;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Laravel\Passport\Http\Middleware\CheckToken;
use Laravel\Passport\Http\Middleware\CheckTokenForAnyScope;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // nginx (and Cloudflare in front of it) terminates TLS and proxies
        // plain HTTP to this app on localhost, so Laravel must trust the
        // X-Forwarded-* headers or it thinks every request is insecure —
        // generating http:// URLs (route()/url()/Ziggy) that the browser
        // then blocks as mixed content on an https:// page.
        // Only honour X-Forwarded-* from the reverse proxy (private/loopback
        // ranges by default; override with TRUSTED_PROXIES, comma-separated, or
        // '*' if you must), so a client reaching the app directly can't spoof
        // its IP and dodge the IP-based rate limits. The list is read from
        // config('app.trusted_proxies') per request by App's TrustProxies —
        // this callback runs before .env/config are loaded.
        $middleware->replace(Illuminate\Http\Middleware\TrustProxies::class, TrustProxies::class);
        $middleware->trustProxies(headers: Request::HEADER_X_FORWARDED_FOR
            | Request::HEADER_X_FORWARDED_HOST
            | Request::HEADER_X_FORWARDED_PORT
            | Request::HEADER_X_FORWARDED_PROTO);

        $middleware->append(HideServerFingerprint::class);
        $middleware->append(SecurityHeaders::class);

        // Auth middleware is sorted ahead of everything else; the host check must
        // still run before it (and after the session starts).
        $middleware->appendToPriorityList(\Illuminate\Session\Middleware\StartSession::class, RestrictByHost::class);

        $middleware->web(append: [
            RestrictByHost::class,
            EnsureSessionIsCurrent::class,
            SetLocale::class,
            HandleInertiaRequests::class,
        ]);

        $middleware->alias([
            'mfa.pending' => MfaPending::class,
            'mfa.required' => EnsureMfaEnabled::class,
            'dashboard' => EnsureCanAccessDashboard::class,
            'honeypot' => \App\Http\Middleware\Honeypot::class,
            'recent.auth' => \App\Http\Middleware\EnsureRecentAuthentication::class,
            'superadmin' => SuperAdmin::class,
            'first-party' => EnsureFirstPartyToken::class,
            'scopes' => CheckToken::class,
            'scope' => CheckTokenForAnyScope::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // A passkey the server cannot verify (wrong site, wrong domain, no biometric, bad
        // signature) is the client's error, not a crash. The reason stays in the log, not the response.
        $exceptions->render(function (\Webauthn\Exception\WebauthnException $e, Request $request) {
            report($e);

            return response()->json(['message' => __('messages.passkey_rejected')], 422);
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        $exceptions->render(function (InvalidMfaCodeException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        $exceptions->render(function (MfaNotEnabledException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        $exceptions->render(function (OAuthClientException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        // Policy denials marked FlashDenial (e.g. an admin acting on a super
        // admin's account) are an in-page error in the admin panel: back with
        // a flash, like the domain exceptions above. Other denials (the `can`
        // route middleware) and JSON requests keep the plain 403. Laravel has
        // already wrapped the AuthorizationException by the time it gets here.
        $exceptions->render(function (AccessDeniedHttpException $e, Request $request) {
            $denial = $e->getPrevious();

            if (
                $request->expectsJson()
                || ! $denial instanceof AuthorizationException
                || $denial->response()?->code() !== FlashDenial::CODE
            ) {
                return null;
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        $exceptions->render(function (StageInUseException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        $exceptions->render(function (PasswordResetException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        $exceptions->render(function (UserNotFoundException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        $exceptions->render(function (DuplicateFamilyRoleException $e, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
            }

            return back()->with('flash', ['type' => 'error', 'message' => $e->getMessage()]);
        });

        // Database connectivity/query failures — deliberately vague to the
        // client (never leak the SQL, table names, or driver message), but
        // visually distinct from a generic 500 so it's obvious at a glance
        // when triaging that this was a DB-layer failure, not app code.
        $exceptions->render(function (QueryException $e, Request $request) {
            $message = "We're unable to complete your request right now. Please try again in a few minutes.";

            if ($request->expectsJson()) {
                return response()->json(['message' => $message], 500);
            }

            if (! config('app.debug')) {
                return Inertia::render('Errors/Error', ['status' => 500, 'variant' => 'database', 'message' => $message])
                    ->toResponse($request)
                    ->setStatusCode(500);
            }
        });

        // Branded error pages for the standard HTTP error statuses, rendered
        // through Inertia so they match the rest of the app. Left alone for
        // API/JSON requests (handled by shouldRenderJsonWhen above) and in
        // local debug mode (so Ignition's stack traces still show).
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request) {
            $status = $response->getStatusCode();

            if (
                ! $request->is('api/*')
                && ! $request->expectsJson()
                && ! config('app.debug')
                && ! $exception instanceof QueryException
                && in_array($status, [401, 403, 404, 419, 500, 502, 503], true)
            ) {
                return Inertia::render('Errors/Error', ['status' => $status])
                    ->toResponse($request)
                    ->setStatusCode($status);
            }

            return $response;
        });
    })->create();
