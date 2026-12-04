<?php

namespace App\Repositories\Eloquent;

use App\Enums\FamilyRole;
use App\Enums\UserRole;
use App\Exceptions\Family\DuplicateFamilyRoleException;
use App\Models\Family;
use App\Models\User;
use Illuminate\Support\Collection;

class FamilyRepository
{
    /**
     * List all families, newest first, with member counts and roles loaded.
     *
     * @return Collection<int, Family>
     */
    public function all(): Collection
    {
        return Family::withCount('users')
            ->with(['father', 'mother', 'children'])
            ->latest()
            ->get();
    }

    public function findById(int $id): Family
    {
        return Family::with(['father', 'mother', 'children'])->findOrFail($id);
    }

    /**
     * Create a new, empty family. Members are assigned afterwards.
     */
    public function create(): Family
    {
        return Family::create();
    }

    public function delete(Family $family): bool
    {
        return (bool) $family->delete();
    }

    /**
     * Assign a user to a family with the given role, moving them out of any
     * family they previously belonged to.
     *
     * @throws DuplicateFamilyRoleException if the role is Father or Mother and
     *                                      another user already holds it in this family.
     */
    public function assignMember(Family $family, User $user, FamilyRole $role): void
    {
        if (in_array($role, [FamilyRole::Father, FamilyRole::Mother], true)) {
            $holder = $family->users()->where('family_role', $role)->where('id', '!=', $user->id)->first();

            if ($holder !== null) {
                throw new DuplicateFamilyRoleException;
            }
        }

        $user->forceFill([
            'family_id' => $family->id,
            'family_role' => $role,
        ])->save();
    }

    /**
     * Remove a user from their family.
     */
    public function removeMember(User $user): void
    {
        $user->forceFill([
            'family_id' => null,
            'family_role' => null,
        ])->save();
    }

    /**
     * Flag every user who belongs to any family as requiring a data update.
     * With $plainUsersOnly, admin-role accounts are left untouched.
     *
     * @return int number of users updated
     */
    public function requireDataUpdateForAllFamilies(bool $plainUsersOnly = false): int
    {
        return User::whereNotNull('family_id')
            ->when($plainUsersOnly, fn ($query) => $query->where('role', UserRole::User->value))
            ->update(['requires_data_update' => true]);
    }

    /**
     * Flag every member of the given family as requiring a data update.
     * With $plainUsersOnly, admin-role accounts are left untouched.
     *
     * @return int number of users updated
     */
    public function requireDataUpdateForFamily(Family $family, bool $plainUsersOnly = false): int
    {
        return $family->users()
            ->when($plainUsersOnly, fn ($query) => $query->where('role', UserRole::User->value))
            ->update(['requires_data_update' => true]);
    }
}
