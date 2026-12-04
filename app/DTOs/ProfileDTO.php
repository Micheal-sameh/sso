<?php

namespace App\DTOs;

use App\Models\User;
use Illuminate\Http\Request;

/**
 * A user's personal contact and profile details. Shared by the read shape
 * (UserDTO) and the create shape (CreateUserDTO); avatar only exists once the
 * user does, so it is null when built from a create request.
 */
readonly class ProfileDTO
{
    public function __construct(
        public ?string $email,
        public ?string $phone,
        public ?string $dateOfBirth,
        public ?string $gender,
        public ?string $avatar = null,
    ) {}

    public static function fromModel(User $user): self
    {
        return new self(
            email: $user->email,
            phone: $user->phone,
            dateOfBirth: $user->date_of_birth?->toDateString(),
            gender: $user->gender?->value,
            avatar: $user->avatar_url,
        );
    }

    public static function fromRequest(Request $request): self
    {
        return new self(
            email: $request->string('email')->toString() ?: null,
            phone: $request->string('phone')->toString() ?: null,
            dateOfBirth: $request->string('date_of_birth')->toString() ?: null,
            gender: $request->string('gender')->toString() ?: null,
        );
    }
}
