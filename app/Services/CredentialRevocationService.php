<?php

namespace App\Services;

use App\Models\Token;
use App\Models\User;
use App\Repositories\Contracts\TokenRepositoryContract;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Invalidates everything a user could still be authenticated with once their
 * password changes or the account is deactivated: OAuth/personal access tokens
 * (and refresh tokens), unredeemed authorization codes, "remember me" cookies,
 * and other browser sessions. Client apps whose tokens are revoked are sent a
 * back-channel logout, so their own local sessions end too.
 */
class CredentialRevocationService
{
    public function __construct(
        protected TokenRepositoryContract $tokenRepository,
        protected OAuthClientService $oauthClientService,
    ) {}

    /**
     * @param  string|null  $keepSessionId  the caller's current session, to keep them signed in
     * @param  string|null  $keepTokenId  the caller's current API token, likewise
     */
    public function revokeAll(User $user, ?string $keepSessionId = null, ?string $keepTokenId = null): void
    {
        // Collected before revoking: afterwards nothing marks which apps the
        // user was signed in to.
        $clientIds = Token::where('user_id', $user->id)
            ->where('revoked', false)
            ->when($keepTokenId !== null, fn ($q) => $q->where('id', '!=', $keepTokenId))
            ->distinct()
            ->pluck('client_id');

        $this->tokenRepository->revokeAllForUser($user->id, $keepTokenId);

        // A code issued moments ago could otherwise still be exchanged.
        DB::table('oauth_auth_codes')->where('user_id', $user->id)->update(['revoked' => true]);

        $user->forceFill(['remember_token' => Str::random(60)])->save();

        if (config('session.driver') === 'database') {
            DB::connection(config('session.connection'))
                ->table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->when($keepSessionId !== null, fn ($q) => $q->where('id', '!=', $keepSessionId))
                ->delete();
        }

        foreach ($clientIds as $clientId) {
            $this->oauthClientService->notifyClientLogout((string) $clientId, $user->id);
        }
    }
}
