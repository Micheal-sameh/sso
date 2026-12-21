<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureMfaEnabled
{
    /** Session key holding the id of the user who signed in with a passkey. */
    public const PASSKEY_SESSION_KEY = 'passkey_user_id';

    /**
     * Block access to protected routes for authenticated users who haven't
     * enabled MFA yet, when MFA is required app-wide (config('mfa.required')).
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! config('mfa.required') || ! $user || $user->usesEmailMfa() || ($user->mfa?->is_enabled ?? false)) {
            return $next($request);
        }

        // A passkey sign-in is already two factors (device + biometric/PIN), so it
        // satisfies the requirement without the authenticator app. Keyed to the user
        // id so switching to another account in the same session doesn't inherit it.
        if ($request->hasSession() && (int) $request->session()->get(self::PASSKEY_SESSION_KEY) === $user->id) {
            return $next($request);
        }

        // "Remember me" after a passkey sign-in: once the session expires, the
        // remember cookie restores the login in a fresh session that has no passkey
        // marker. A user who has a passkey (and no authenticator app) can only have
        // met this requirement through it, so re-stamp the new session instead of
        // bouncing them to the MFA setup page.
        if ($request->hasSession()
            && Auth::guard('web')->viaRemember()
            && $user->passkeys()->exists()) {
            $request->session()->put(self::PASSKEY_SESSION_KEY, $user->id);

            return $next($request);
        }

        // Per-account exemption (e.g. the app-review account).
        if (in_array($user->membership_code, config('mfa.exempt_codes', []), true)) {
            return $next($request);
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Two-factor authentication is required. Please enable it to continue.',
                'mfa_setup_required' => true,
            ], 403);
        }

        // Remember where they were headed (e.g. an OAuth authorize request from
        // another app) so they can be sent back once MFA is enabled.
        if ($request->isMethod('GET')) {
            $request->session()->put('url.intended', $request->fullUrl());
        }

        return redirect()->route('account.mfa')
            ->with('flash', ['type' => 'warning', 'message' => 'You must enable two-factor authentication to continue.']);
    }
}
