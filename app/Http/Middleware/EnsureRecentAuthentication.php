<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Step-up check for adding a passkey. A passkey is a long-lived way in, so a
 * hijacked session must not be able to plant one: the caller has to have signed
 * in a few minutes ago (typing their password, or using a passkey), or have
 * re-entered their password via PasskeyController::confirmPassword().
 *
 * Removing a passkey is not gated; that only ever reduces access.
 */
class EnsureRecentAuthentication
{
    /** How long a sign-in or a password confirmation counts as recent. */
    public const WINDOW_SECONDS = 600;

    /** Session key set when the user re-enters their password. */
    public const CONFIRMED_AT = 'passkey_password_confirmed_at';

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isMethod('DELETE') || ! $request->hasSession() || $this->isRecent($request)) {
            return $next($request);
        }

        return new JsonResponse([
            'message' => __('messages.confirm_password_to_add_passkey'),
            'requires_password' => true,
        ], 423);
    }

    private function isRecent(Request $request): bool
    {
        $session = $request->session();
        $cutoff = microtime(true) - self::WINDOW_SECONDS;

        return (float) $session->get(EnsureSessionIsCurrent::SIGNED_IN_AT, 0) >= $cutoff
            || (float) $session->get(self::CONFIRMED_AT, 0) >= $cutoff;
    }
}
