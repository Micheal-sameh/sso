<?php

namespace App\Repositories\Eloquent;

use App\Models\Group;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class GroupRepository
{
    /**
     * List all groups ordered by name, with a count of member users.
     */
    public function all(): Collection
    {
        return Group::withCount('users')->orderBy('name')->get();
    }

    /**
     * One page of groups ordered by name with member counts, optionally
     * filtered by a search term on name, abbreviation or description.
     */
    public function paginate(int $perPage, ?string $search = null): LengthAwarePaginator
    {
        $like = $search === null ? null : '%'.addcslashes($search, '%_\\').'%';

        return Group::withCount('users')
            ->when($search, fn ($query) => $query->where(
                fn ($q) => $q->where('name', 'like', $like)
                    ->orWhere('abbreviation', 'like', $like)
                    ->orWhere('description', 'like', $like)
            ))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Totals over every group (not just one page) for the summary strip.
     *
     * @return array{groups: int, users: int}
     */
    public function totals(): array
    {
        return ['groups' => Group::count(), 'users' => DB::table('user_group')->count()];
    }

    /**
     * Create a new group.
     */
    public function create(array $data): Group
    {
        return Group::create($data);
    }

    /**
     * Update an existing group.
     */
    public function update(Group $group, array $data): Group
    {
        $group->update($data);

        return $group->fresh();
    }

    /**
     * Delete a group. Membership and client access rows for it cascade-delete
     * automatically since group membership is optional, unlike Stage.
     */
    public function delete(Group $group): bool
    {
        return (bool) $group->delete();
    }
}
