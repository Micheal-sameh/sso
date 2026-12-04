<?php

namespace App\DTOs;

use Illuminate\Http\Request;

/** The membership code and password a user signs in with. */
readonly class CredentialsDTO
{
    public function __construct(
        public string $membershipCode,
        public string $password,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            membershipCode: $request->string('membership_code')->toString(),
            password: $request->string('password')->toString(),
        );
    }
}
