<?php

namespace App\Repositories\Eloquent;

use App\DTOs\CreateUserDTO;
use App\Enums\AdminRole;
use App\Enums\UserRole;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class UserRepository
{
    /**
     * Find a user by email, eager loading their MFA settings.
     */
    public function findByEmail(string $email): ?User
    {
        return User::where('email', $email)->with(['mfa', 'roles.permissions', 'permissions', 'stage', 'groups', 'media'])->first();
    }

    /**
     * Find a user by membership code, eager loading their MFA settings.
     */
    public function findByMembershipCode(string $membershipCode): ?User
    {
        return User::where('membership_code', $membershipCode)->with(['mfa', 'roles.permissions', 'permissions', 'stage', 'groups', 'media'])->first();
    }

    /**
     * The email of the user with this membership code, or null when there is no such
     * user or they have none. Only reads the one column (no relations).
     */
    public function findEmailByMembershipCode(string $membershipCode): ?string
    {
        return User::where('membership_code', $membershipCode)->value('email');
    }

    /**
     * Find a user by UUID or fail, eager loading their MFA settings.
     */
    public function findByUuid(string $uuid): User
    {
        return User::where('uuid', $uuid)->with(['mfa', 'roles.permissions', 'permissions', 'stage', 'groups', 'media'])->firstOrFail();
    }

    /**
     * Find a user by primary key or fail, eager loading their MFA settings.
     */
    public function findById(int $id): User
    {
        return User::with(['mfa', 'roles.permissions', 'permissions', 'stage', 'groups', 'media'])->findOrFail($id);
    }

    /**
     * Paginate users, optionally filtered by search term, role, and stage.
     */
    public function paginate(int $perPage = 20, ?string $search = null, ?UserRole $role = null, ?int $stageId = null): LengthAwarePaginator
    {
        return User::query()
            ->with(['roles.permissions', 'permissions', 'stage', 'groups', 'mfa', 'media', 'family.father', 'family.mother', 'family.children'])
            ->when($search, fn ($query) => $query->where(
                fn ($q) => $q->where('name', 'like', $this->likeTerm($search))
                    ->orWhere('email', 'like', $this->likeTerm($search))
                    ->orWhere('membership_code', 'like', $this->likeTerm($search))
            ))
            ->when($role, fn ($query) => $query->where('role', $role))
            ->when($stageId, fn ($query) => $query->where('stage_id', $stageId))
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Paginate users who currently hold an admin panel role (Admin or Super Admin),
     * optionally filtered by search term.
     */
    public function paginateAdmins(int $perPage = 20, ?string $search = null): LengthAwarePaginator
    {
        return User::query()
            ->with(['roles.permissions', 'permissions', 'stage', 'groups', 'mfa', 'media', 'family.father', 'family.mother', 'family.children'])
            // A whereIn on the primary key, fed by model_has_roles (whose primary key
            // leads with role_id), instead of a correlated whereHas that runs a
            // subquery for every user row. The search LIKEs below then only touch
            // the handful of admin rows rather than scanning the whole users table.
            ->whereIn('users.id', fn ($query) => $query
                ->select('mhr.'.config('permission.column_names.model_morph_key'))
                ->from(config('permission.table_names.model_has_roles').' as mhr')
                ->join(config('permission.table_names.roles').' as r', 'r.id', '=', 'mhr.role_id')
                ->where('mhr.model_type', (new User)->getMorphClass())
                ->whereIn('r.name', [AdminRole::SuperAdmin->value, AdminRole::Admin->value]))
            ->when($search, fn ($query) => $query->where(
                fn ($q) => $q->where('name', 'like', $this->likeTerm($search))
                    ->orWhere('email', 'like', $this->likeTerm($search))
                    ->orWhere('membership_code', 'like', $this->likeTerm($search))
            ))
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Create a new user from the given DTO.
     */
    public function create(CreateUserDTO $dto): User
    {
        return User::create([
            'uuid' => Str::uuid()->toString(),
            'membership_code' => $dto->credentials->membershipCode,
            'name' => $dto->name,
            'email' => $dto->profile->email,
            'phone' => $dto->profile->phone,
            'date_of_birth' => $dto->profile->dateOfBirth,
            'gender' => $dto->profile->gender,
            'password' => $dto->credentials->password,
            'role' => $dto->role,
            'stage_id' => $dto->stageId,
        ]);
    }

    /**
     * Update a user with the given attributes.
     */
    public function update(User $user, array $data): User
    {
        $user->update($data);

        // No eager loads: the follow-up steps (role sync, access revocation, client
        // push) load what they use, and most updates never need the rest.
        return $user->fresh();
    }

    /**
     * Toggle a user's active status.
     */
    public function toggleActive(User $user): User
    {
        $user->update(['is_active' => ! $user->is_active]);

        return $user->fresh();
    }

    /**
     * Toggle whether a user must update their data before authenticating into other apps.
     */
    public function toggleRequiresDataUpdate(User $user): User
    {
        $user->update(['requires_data_update' => ! $user->requires_data_update]);

        return $user->fresh();
    }

    /**
     * Toggle a user's SSO admin access by granting or revoking the super admin role.
     */
    public function toggleAdminAccess(User $user, string $roleName): User
    {
        if ($user->hasRole($roleName)) {
            $user->removeRole($roleName);
        } else {
            $user->assignRole($roleName);
        }

        return $user->fresh(['mfa', 'roles.permissions', 'permissions', 'stage', 'groups', 'media']);
    }

    /**
     * Add a user to a group without disturbing their other group memberships.
     */
    public function attachGroup(User $user, int $groupId): void
    {
        $user->groups()->syncWithoutDetaching([$groupId]);
    }

    /**
     * Remove a user from a group.
     */
    public function detachGroup(User $user, int $groupId): void
    {
        $user->groups()->detach($groupId);
    }

    /**
     * List every user's identifying fields only, for lightweight admin pickers.
     */
    public function allLite(): Collection
    {
        return User::query()
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'membership_code', 'stage_id']);
    }

    /**
     * Active users whose date of birth falls on today's month and day.
     */
    public function withBirthdayToday(): Collection
    {
        return $this->withBirthdayOnDate(now()->month, now()->day);
    }

    /**
     * Active users whose date of birth falls on the given month/day, regardless of year.
     */
    public function withBirthdayOnDate(int $month, int $day): Collection
    {
        return User::query()
            ->with(['roles.permissions', 'permissions', 'stage', 'groups', 'mfa', 'media', 'family.father', 'family.mother', 'family.children'])
            ->active()
            ->whereNotNull('date_of_birth')
            ->whereMonth('date_of_birth', $month)
            ->whereDay('date_of_birth', $day)
            ->orderBy('name')
            ->get();
    }

    /**
     * Active users whose birthday (month/day, any year) falls within the inclusive date range,
     * ordered by when the birthday occurs in that range. Ranges are capped at one year.
     */
    public function withBirthdayBetween(CarbonInterface $from, CarbonInterface $to): Collection
    {
        $order = [];
        $cursor = $from->copy()->startOfDay();
        $end = $to->copy()->startOfDay();

        while ($cursor->lte($end) && count($order) < 366) {
            $order[$cursor->format('m-d')] ??= count($order);
            $cursor->addDay();
        }

        $keys = array_keys($order);

        return User::query()
            ->with(['roles.permissions', 'permissions', 'stage', 'groups', 'mfa', 'media', 'family.father', 'family.mother', 'family.children'])
            ->active()
            ->whereNotNull('date_of_birth')
            ->whereRaw("DATE_FORMAT(date_of_birth, '%m-%d') in (".implode(',', array_fill(0, count($keys), '?')).')', $keys)
            ->orderBy('name')
            ->get()
            ->sortBy(fn (User $user) => $order[$user->date_of_birth->format('m-d')] ?? PHP_INT_MAX)
            ->values();
    }

    /**
     * Turn a search box value into a LIKE pattern that matches it literally:
     * %, _ and backslashes typed by the user are escaped instead of acting as wildcards.
     */
    private function likeTerm(string $search): string
    {
        return '%'.addcslashes($search, '%_\\').'%';
    }
}
