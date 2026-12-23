<?php

namespace App\DTOs;

use App\Models\User;

/** What a user belongs to: their stage, groups and family. */
readonly class UserAffiliationsDTO
{
    public function __construct(
        public StageDTO $stage,
        /** @var array<int, array{id: int, name: string, abbreviation: ?string}> */
        public array $groups,
        /** @var array{id: int, role: ?string, father: ?array{id: int, name: string}, mother: ?array{id: int, name: string}, children: array<int, array{id: int, name: string}>}|null */
        public ?array $family,
    ) {}

    public static function fromModel(User $user): self
    {
        return new self(
            stage: StageDTO::fromModel($user->stage),
            groups: $user->groups->map(fn ($group) => ['id' => $group->id, 'name' => $group->name, 'abbreviation' => $group->abbreviation])->all(),
            family: $user->family === null ? null : [
                'id' => $user->family->id,
                'role' => $user->family_role?->value,
                'father' => $user->family->father === null ? null : ['id' => $user->family->father->id, 'name' => $user->family->father->name],
                'mother' => $user->family->mother === null ? null : ['id' => $user->family->mother->id, 'name' => $user->family->mother->name],
                'children' => $user->family->children->map(fn ($child) => ['id' => $child->id, 'name' => $child->name])->all(),
            ],
        );
    }
}
