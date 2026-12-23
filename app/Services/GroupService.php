<?php

namespace App\Services;

use App\DTOs\GroupDTO;
use App\Models\Group;
use App\Models\User;
use App\Repositories\Eloquent\GroupRepository;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class GroupService
{
    public function __construct(
        protected GroupRepository $groupRepository,
        protected OAuthClientService $oauthClientService,
    ) {}

    /**
     * List all groups ordered for display, with member counts.
     */
    public function listAll(): Collection
    {
        return $this->groupRepository->all();
    }

    public function paginate(int $perPage, ?string $search): LengthAwarePaginator
    {
        return $this->groupRepository->paginate($perPage, $search);
    }

    /** @return array{groups: int, users: int} */
    public function totals(): array
    {
        return $this->groupRepository->totals();
    }

    /**
     * Create a new group from the given DTO.
     */
    public function create(GroupDTO $dto): Group
    {
        return $this->groupRepository->create([
            'name' => $dto->name,
            'abbreviation' => $dto->abbreviation,
            'description' => $dto->description,
        ]);
    }

    /**
     * Update an existing group from the given DTO.
     */
    public function update(Group $group, GroupDTO $dto): Group
    {
        return $this->groupRepository->update($group, [
            'name' => $dto->name,
            'abbreviation' => $dto->abbreviation,
            'description' => $dto->description,
        ]);
    }

    /**
     * Delete a group.
     */
    public function delete(Group $group): void
    {
        $members = $group->users()->get();

        $this->groupRepository->delete($group);

        // Members may have reached group-restricted apps only through this group.
        $members->each(fn (User $user) => $this->oauthClientService->revokeLostAccess($user));
    }
}
