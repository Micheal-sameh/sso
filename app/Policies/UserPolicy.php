<?php

namespace App\Policies;

use App\Enums\AdminPermission;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Who may act on which user account.
 *
 * Panel users without "manage admin access" (admins, secretaries) may act on
 * plain users only, never on an admin-role account; otherwise an admin or
 * secretary could reset a super admin's password/MFA and take it over.
 */
class UserPolicy
{
    /**
     * Assign or change the Admin and Super Admin roles, and act on any
     * admin-role account.
     */
    public function manageAdmins(User $actor): bool
    {
        return $actor->can(AdminPermission::ManageAdminAccess->value);
    }

    /**
     * Account-level actions on someone else (status, groups, app access,
     * reset/avatar links, MFA reset, families, ...).
     */
    public function manage(User $actor, User $target): Response
    {
        return $this->isPlainUser($target) || $this->manageAdmins($actor)
            ? Response::allow()
            : FlashDenial::because(__('messages.unauthorized_account_action'));
    }

    /**
     * Edit an account's details. Unlike manage(), anyone may edit their own;
     * what they may change about themselves is limited by changeRole() and
     * changeStage().
     */
    public function update(User $actor, User $target): Response
    {
        return $actor->is($target) ? Response::allow() : $this->manage($actor, $target);
    }

    /**
     * Create an account with the given role: anything but a plain user needs
     * "manage admin access".
     */
    public function create(User $actor, UserRole $role): Response
    {
        return $role === UserRole::User || $this->manageAdmins($actor)
            ? Response::allow()
            : FlashDenial::because(__('messages.unauthorized_role_change'));
    }

    /**
     * Move an account to $newRole. Nobody changes their own role, and any
     * actual change involves an admin role on one side, so it needs "manage
     * admin access".
     */
    public function changeRole(User $actor, User $target, UserRole $newRole): Response
    {
        if ($newRole === $target->role) {
            return Response::allow();
        }

        if ($actor->is($target)) {
            return FlashDenial::because(__('messages.cannot_change_own_role'));
        }

        return $this->manageAdmins($actor)
            ? Response::allow()
            : FlashDenial::because(__('messages.unauthorized_role_change'));
    }

    /**
     * Move an account to another stage. Stage decides which stage-restricted
     * apps an account can use, so an admin or secretary can't move themselves
     * (as they can't attach groups or app access to themselves either).
     */
    public function changeStage(User $actor, User $target, int $stageId): Response
    {
        if (! $actor->is($target) || $stageId === (int) $target->stage_id || $this->manageAdmins($actor)) {
            return Response::allow();
        }

        return FlashDenial::because(__('messages.cannot_change_own_stage'));
    }

    /**
     * Grant or revoke someone's Admin role. Never your own.
     */
    public function toggleAdminAccess(User $actor, User $target): Response
    {
        if ($actor->is($target)) {
            return FlashDenial::because(__('messages.cannot_change_own_admin_access'));
        }

        return $this->manageAdmins($actor) ? Response::allow() : Response::deny();
    }

    /**
     * A plain user in both places admin authority lives: the role column and
     * the spatie roles. toggleAdminAccess grants the spatie Admin role without
     * changing the column, and that role is what OAuth clients see as is_admin.
     */
    private function isPlainUser(User $user): bool
    {
        return $user->role === UserRole::User
            && $user->roles()->pluck('name')->diff([UserRole::User->value])->isEmpty();
    }
}
