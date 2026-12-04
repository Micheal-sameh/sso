<?php

namespace App\DTOs;

use App\Models\Stage;

readonly class StageDTO
{
    public function __construct(
        public int $id,
        public string $name,
        public string $code,
    ) {}

    public static function fromModel(Stage $stage): self
    {
        return new self(
            id: $stage->id,
            name: $stage->name,
            code: $stage->code,
        );
    }

    /**
     * @return array{id: int, name: string, code: string}
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
        ];
    }
}
