<?php

namespace App\Services;

use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Models\Token;
use App\Models\User;
use App\Repositories\Eloquent\TokenRepository;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Passkeys\Actions\DeletePasskey;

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
        protected TokenRepository $tokenRepository,
        protected OAuthClientService $oauthClientService,
    ) {}

    /**
     * @param  string|null  $keepSessionId  the caller's current session, to keep them signed in
     * @param  string|null  $keepTokenId  the caller's current API token, likewise
     */
    public function revokeAll(User $user, ?string $keepSessionId = null, ?string $keepTokenId = null, bool $removePasskeys = false): void
    {
        // Account recovery (forgotten password, admin reset, MFA reset): a passkey an attacker
        // planted would otherwise survive it, so the owner starts again with a fresh one.
        // Sessions created with a removed passkey end via EnsureSessionIsCurrent.
        if ($removePasskeys) {
            $user->passkeys()->get()->each(fn ($passkey) => app(DeletePasskey::class)($user, $passkey));
        }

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

        // Ends every other web session on its next request, with any session
        // driver (see EnsureSessionIsCurrent). Written directly so the
        // microseconds survive (Eloquent's date format would drop them).
        $revokedAt = now();
        DB::table($user->getTable())->where('id', $user->id)
            ->update(['credentials_revoked_at' => $revokedAt->format('Y-m-d H:i:s.u')]);
        $user->setRawAttributes(['credentials_revoked_at' => $revokedAt->format('Y-m-d H:i:s.u')] + $user->getAttributes(), true);

        // The caller's own session (e.g. changing their own password) stays signed in.
        if ($keepSessionId !== null && request()->hasSession() && request()->session()->getId() === $keepSessionId) {
            request()->session()->put(EnsureSessionIsCurrent::SIGNED_IN_AT, microtime(true));
        }

        // With the database driver, also delete other sessions outright.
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
