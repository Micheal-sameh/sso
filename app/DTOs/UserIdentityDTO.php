<?php

namespace App\DTOs;

use App\Models\User;

/** Who a user is: their ids, membership code and display name. */
readonly class UserIdentityDTO
{
    public function __construct(
        public int $id,
        public string $uuid,
        public string $membershipCode,
        public string $name,
    ) {}

    public static function fromModel(User $user): self
    {
        return new self(
            id: $user->id,
            uuid: $user->uuid,
            membershipCode: $user->membership_code,
            name: $user->name,
        );
    }
}
