<?php

namespace App\Repositories\Eloquent;

use App\Models\AvatarUploadToken;
use App\Models\User;
use Illuminate\Support\Str;

class AvatarUploadTokenRepository
{
    /**
     * Issue a fresh one-time upload token for the user, invalidating any
     * previously issued tokens so only the newest link stays valid.
     */
    public function create(User $user): AvatarUploadToken
    {
        AvatarUploadToken::where('user_id', $user->id)->delete();

        $plain = Str::random(64);

        // Only a hash is stored, so a leaked database cannot be replayed as
        // live links; the plaintext lives solely on the returned instance
        // (never saved) for building the link handed to the user.
        $record = AvatarUploadToken::create([
            'user_id' => $user->id,
            'token' => hash('sha256', $plain),
            'expires_at' => now()->addMinutes(3),
        ]);
        $record->setAttribute('token', $plain);
        $record->syncOriginal();

        return $record;
    }

    /**
     * Find a token that is unused and not yet expired, eager loading its user.
     */
    public function findValid(string $token): ?AvatarUploadToken
    {
        return AvatarUploadToken::with('user')
            ->where('token', hash('sha256', $token))
            ->whereNull('used_at')
            ->where('expires_at', '>', now())
            ->first();
    }

    /**
     * Atomically claim a token so it cannot be used again.
     *
     * @return bool false if another request already claimed it
     */
    public function markUsed(AvatarUploadToken $token): bool
    {
        // Conditional UPDATE: of two concurrent requests only one claims it.
        return AvatarUploadToken::whereKey($token->getKey())
            ->whereNull('used_at')
            ->update(['used_at' => now()]) === 1;
    }
}
