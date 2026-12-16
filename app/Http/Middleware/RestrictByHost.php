<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Splits the one app across two hostnames.
 *
 * - AUTH_HOST (auth.…) is for authentication only: the OAuth flow plus the
 *   pages it needs. Login/MFA pages only exist there for someone who was sent
 *   from an app's /oauth/authorize; opened directly, or any dashboard URL,
 *   a GET is redirected to the same path on ACCOUNTS_HOST (other methods 404).
 * - ACCOUNTS_HOST (accounts.…) is the management dashboard; it never serves
 *   the OAuth consent screen.
 *
 * Unset hosts (local dev, tests) disable the split. Only web routes pass
 * through here, so the token/userinfo API is unaffected.
 */
class RestrictByHost
{
    /** Always reachable on the auth host. */
    private const AUTH_HOST_OPEN = [
        'oauth/*', 'logout', 'locale/*', 'accounts/*', 'up',
        'forgot-password', 'reset-password/*', 'email/verify/*', 'avatar-upload/*',
        // JSON endpoints behind `auth`: the passkey set-up prompt runs on the consent screen.
        'user/passkeys', 'user/passkeys/*', 'account/passkeys/*',
    ];

    /** Reachable on the auth host only as part of an OAuth sign-in. */
    private const AUTH_HOST_OAUTH_ONLY = [
        'login', 'account/mfa', 'account/mfa/*',
        'passkeys/login', 'passkeys/login/options',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $host = strtolower($request->getHost());
        $authHost = $this->configured('auth_host');
        $accountsHost = $this->configured('accounts_host');

        if ($authHost !== null && $host === $authHost && ! $this->allowedOnAuthHost($request)) {
            // Browsers opening auth.* directly are sent to the same page on the
            // dashboard host; anything else (form posts, etc.) is a plain 404.
            if ($accountsHost !== null && $request->isMethod('GET')) {
                return redirect()->away($request->getScheme().'://'.$accountsHost.$request->getRequestUri());
            }

            abort(404);
        }

        if ($accountsHost !== null && $host === $accountsHost && $request->is('oauth/authorize')) {
            abort(404);
        }

        return $next($request);
    }

    private function allowedOnAuthHost(Request $request): bool
    {
        if ($request->is(...self::AUTH_HOST_OPEN)) {
            return true;
        }

        // Second factor of a login that was already started.
        if ($request->is('mfa') && $request->session()->get('mfa_pending')) {
            return true;
        }

        return $request->is(...self::AUTH_HOST_OAUTH_ONLY) && $this->cameFromOAuth($request);
    }

    private function cameFromOAuth(Request $request): bool
    {
        $intended = (string) $request->session()->get('url.intended', '');

        return (string) parse_url($intended, PHP_URL_PATH) === '/oauth/authorize';
    }

    private function configured(string $key): ?string
    {
        $value = config("app.$key");

        return is_string($value) && $value !== '' ? strtolower($value) : null;
    }
}
