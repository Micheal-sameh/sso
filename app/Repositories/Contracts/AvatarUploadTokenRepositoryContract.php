<?php

namespace App\Repositories\Contracts;

use App\Models\AvatarUploadToken;
use App\Models\User;

interface AvatarUploadTokenRepositoryContract
{
    /**
     * Issue a fresh one-time upload token for the user, invalidating any
     * previously issued tokens so only the newest link stays valid.
     */
    public function create(User $user): AvatarUploadToken;

    /**
     * Find a token that is unused and not yet expired, eager loading its user.
     */
    public function findValid(string $token): ?AvatarUploadToken;

    /**
     * Atomically claim a token so it cannot be used again.
     *
     * @return bool false if another request already claimed it
     */
    public function markUsed(AvatarUploadToken $token): bool;
}
