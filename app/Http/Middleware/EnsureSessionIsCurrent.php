<?php

namespace App\Http\Middleware;

use App\Listeners\AuditPasskeyActivity;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Passkeys\Passkey;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ends a signed-in web session as soon as it is no longer allowed: the
 * account was deactivated, or its credentials were revoked (password reset or
 * change, MFA reset, deactivation) after this session signed in.
 *
 * CredentialRevocationService can only delete other sessions directly when
 * they live in the database. This check works with any session driver
 * (redis, file, cookie), because it compares the session's sign-in time with
 * the user's credentials_revoked_at on every request.
 */
class EnsureSessionIsCurrent
{
    /** Session key holding when this session signed in (microtime float). */
    public const SIGNED_IN_AT = 'auth_signed_in_at';

    public function handle(Request $request, Closure $next): Response
    {
        $user = Auth::guard('web')->user();

        if (! $user instanceof User || ! $request->hasSession()) {
            return $next($request);
        }

        $session = $request->session();
        $signedInAt = $session->get(self::SIGNED_IN_AT);
        $revokedAt = $user->credentials_revoked_at?->getPreciseTimestamp(6);

        $passkeyId = $session->get(AuditPasskeyActivity::SESSION_KEY);

        $stale = ! $user->is_active
            || ($signedInAt !== null && $revokedAt !== null && $revokedAt / 1_000_000 > (float) $signedInAt)
            // Signed in with a passkey that has since been removed (lost phone, admin action).
            || ($passkeyId !== null && ! Passkey::whereKey($passkeyId)->exists());

        if ($stale) {
            Auth::guard('web')->logout();
            $session->invalidate();
            $session->regenerateToken();

            return $request->expectsJson()
                ? response()->json(['message' => __('messages.session_ended')], 401)
                : redirect()->route('login')->with('flash', ['type' => 'error', 'message' => __('messages.session_ended')]);
        }

        // Sessions created before this check existed get stamped on first use.
        if ($signedInAt === null) {
            $session->put(self::SIGNED_IN_AT, microtime(true));
        }

        return $next($request);
    }
}
