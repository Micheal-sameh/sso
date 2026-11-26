<?php

namespace App\Repositories\Contracts;

use App\Models\PasswordResetLinkToken;
use App\Models\User;

interface PasswordResetLinkTokenRepositoryContract
{
    /**
     * Issue a fresh one-time reset token for the user, invalidating any
     * previously issued tokens so only the newest link stays valid.
     */
    public function create(User $user): PasswordResetLinkToken;

    /**
     * Find a token that is unused and not yet expired, eager loading its user.
     */
    public function findValid(string $token): ?PasswordResetLinkToken;

    /**
     * Atomically claim a token so it cannot be used again.
     *
     * @return bool false if another request already claimed it
     */
    public function markUsed(PasswordResetLinkToken $token): bool;
}
