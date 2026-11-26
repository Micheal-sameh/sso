<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Passport\AccessToken;
use Laravel\Passport\Passport;
use Symfony\Component\HttpFoundation\Response;

/**
 * Restrict an `auth:api` route to tokens minted for this SSO's own first-party
 * apps (the personal-access client behind /api/auth/login).
 *
 * `auth:api` alone accepts any valid Passport token — including one a
 * third-party OAuth client obtained through the consent screen for just
 * `openid profile email`. Without this check such a client could manage the
 * user's account (replace their MFA secret, revoke other apps, read the full
 * profile), far beyond what the user consented to.
 */
class EnsureFirstPartyToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->user()?->currentAccessToken();

        $clientId = $token instanceof AccessToken
            ? $token->oauth_client_id
            : ($token->client_id ?? null);

        $client = $clientId !== null ? Passport::clientModel()::find($clientId) : null;

        if ($client === null || $client->revoked || ! $client->hasGrantType('personal_access')) {
            return response()->json([
                'message' => 'This access token is not permitted to use this endpoint.',
            ], 403);
        }

        return $next($request);
    }
}
