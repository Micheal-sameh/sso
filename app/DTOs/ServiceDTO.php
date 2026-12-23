<?php

namespace App\DTOs;

use Illuminate\Http\Request;

readonly class ServiceDTO
{
    public function __construct(
        public string $name,
        public ?string $abbreviation,
        public ?string $description,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            name: $request->string('name')->toString(),
            abbreviation: $request->string('abbreviation')->trim()->toString() ?: null,
            description: $request->string('description')->toString() ?: null,
        );
    }
}
