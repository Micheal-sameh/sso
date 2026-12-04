<?php

namespace App\DTOs;

use App\Models\User;

/** The state of a user's record: whether it needs updating, and when it was verified, created and changed. */
readonly class UserRecordDTO
{
    public function __construct(
        public bool $requiresDataUpdate,
        public ?string $emailVerifiedAt,
        public ?string $createdAt,
        public ?string $updatedAt,
    ) {}

    public static function fromModel(User $user): self
    {
        return new self(
            requiresDataUpdate: $user->requires_data_update,
            emailVerifiedAt: $user->email_verified_at?->toIso8601String(),
            createdAt: $user->created_at?->format('d M Y, H:i'),
            updatedAt: $user->updated_at?->format('d M Y, H:i'),
        );
    }
}
