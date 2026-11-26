<?php

namespace App\Services;

use App\DTOs\CreateUserDTO;
use App\Enums\AdminPermission;
use App\Enums\AdminRole;
use App\Enums\UserRole;
use App\Exceptions\Auth\SelfModificationException;
use App\Exceptions\Auth\UnauthorizedRoleChangeException;
use App\Models\User;
use App\Repositories\Contracts\AvatarUploadTokenRepositoryContract;
use App\Repositories\Contracts\UserRepositoryContract;
use App\Support\MediaFileName;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;

class UserService
{
    public function __construct(
        protected UserRepositoryContract $userRepository,
        protected AvatarUploadTokenRepositoryContract $avatarUploadTokenRepository,
        protected OAuthClientService $oauthClientService,
        protected CredentialRevocationService $credentialRevocationService,
        protected EmailVerificationService $emailVerificationService,
    ) {}

    /**
     * Create a new user from the given DTO, granting the matching admin
     * role automatically when created as Admin or Super Admin.
     */
    public function create(CreateUserDTO $dto): User
    {
        if ($dto->role !== UserRole::User && ! $this->canManageAdminAccess()) {
            throw new UnauthorizedRoleChangeException;
        }

        $user = $this->userRepository->create($dto);

        if ($dto->role !== UserRole::User) {
            $user->assignRole($dto->role->value);
        }

        $this->emailVerificationService->send($user);

        return $user;
    }

    /**
     * Update a user's admin-editable details (name, email, phone, date of birth, stage, role, avatar),
     * keeping the Spatie role assignment in sync with the chosen role. The membership
     * code is permanently immutable once a user is created, even for a super admin.
     *
     * @throws SelfModificationException
     */
    public function updateDetails(User $user, array $validated): User
    {
        $newRole = UserRole::from($validated['role']);

        if (Auth::id() === $user->id && $newRole !== $user->role) {
            throw new SelfModificationException(__('messages.cannot_change_own_role'));
        }

        $touchesAdminRole = $newRole !== UserRole::User || $user->role !== UserRole::User;

        if ($newRole !== $user->role && $touchesAdminRole && ! $this->canManageAdminAccess()) {
            throw new UnauthorizedRoleChangeException;
        }

        // Stage decides which stage-restricted apps an account can use, so an
        // admin or secretary editing their own profile can't move themselves
        // into another stage (as they can't attach groups or app access to
        // themselves either).
        if (Auth::id() === $user->id
            && (int) $validated['stage_id'] !== (int) $user->stage_id
            && ! $this->canManageAdminAccess()) {
            throw new SelfModificationException(__('messages.cannot_change_own_stage'));
        }

        $roleChanged = $newRole !== $user->role;
        $emailChanged = strcasecmp((string) $user->email, (string) $validated['email']) !== 0;

        $user = $this->userRepository->update($user, [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'date_of_birth' => $validated['date_of_birth'] ?? null,
            'gender' => $validated['gender'] ?? null,
            'stage_id' => $validated['stage_id'],
            'role' => $newRole,
        ]);

        if (isset($validated['avatar']) && $validated['avatar'] instanceof UploadedFile) {
            $this->updateAvatar($user, $validated['avatar']);
        }

        // Re-sync admin roles only on an actual role change: an unchanged edit
        // must not silently strip an Admin role granted via toggleAdminAccess.
        if ($roleChanged) {
            $user->syncRoles($newRole === UserRole::User ? [] : [$newRole->value]);
        }

        // A new address hasn't been verified, so email_verified must not carry
        // over (clients link accounts by verified email).
        if ($emailChanged) {
            $user->forceFill(['email_verified_at' => null])->save();
            $this->emailVerificationService->send($user);
        }

        // A stage change can take away access to stage-restricted apps. Revoke
        // first, so the profile push below only reaches apps still allowed.
        $this->oauthClientService->revokeLostAccess($user);

        $this->oauthClientService->notifyClientsUserUpdated($user);

        return $user->fresh(['mfa', 'stage', 'roles']);
    }

    /**
     * Replace a user's profile picture, used both by the admin edit form and
     * the tokenized self-service avatar upload link.
     */
    public function updateAvatar(User $user, UploadedFile $avatar): void
    {
        $user->addMedia($avatar)
            ->usingFileName(MediaFileName::for($avatar, 'avatar'))
            ->toMediaCollection('avatar');
    }

    /**
     * Remove a user's profile picture, if one is set.
     */
    public function removeAvatar(User $user): void
    {
        $user->clearMediaCollection('avatar');
    }

    /**
     * Issue a one-time, 3-minute upload link a user can visit, without logging
     * in, to upload their own profile picture. Intended for an admin to copy
     * and relay via another channel (e.g. WhatsApp). Generating a new link
     * invalidates any link issued to the same user previously.
     */
    public function generateAvatarUploadLink(User $user): string
    {
        $token = $this->avatarUploadTokenRepository->create($user);

        return route('avatar-upload.show', ['token' => $token->token]);
    }

    /**
     * Change the authenticated user's own password after current-password verification
     * (enforced by UpdateOwnPasswordRequest's `current_password` rule).
     */
    public function updateOwnPassword(User $user, string $password, ?string $keepSessionId = null, ?string $keepTokenId = null): void
    {
        $user->forceFill(['password' => $password])->save();

        $this->credentialRevocationService->revokeAll($user, $keepSessionId, $keepTokenId);
    }

    /**
     * End every session and token the user holds (e.g. after an admin MFA reset).
     */
    public function revokeAllCredentials(User $user): void
    {
        $this->credentialRevocationService->revokeAll(
            $user,
            Auth::id() === $user->id ? session()->getId() : null,
        );
    }

    /**
     * Paginate users, optionally filtered by search term, role, and stage.
     */
    public function paginate(int $perPage, ?string $search, ?UserRole $role, ?int $stageId = null): LengthAwarePaginator
    {
        return $this->userRepository->paginate($perPage, $search, $role, $stageId);
    }

    /**
     * Active users whose date of birth falls on the given month/day, regardless of year.
     */
    public function birthdaysOnDate(int $month, int $day): Collection
    {
        return $this->userRepository->withBirthdayOnDate($month, $day);
    }

    /**
     * Active users whose birthday falls within the inclusive date range, regardless of year.
     */
    public function birthdaysBetween(CarbonInterface $from, CarbonInterface $to): Collection
    {
        return $this->userRepository->withBirthdayBetween($from, $to);
    }

    /**
     * Paginate users who currently hold an admin panel role, optionally filtered by search term.
     */
    public function paginateAdmins(int $perPage, ?string $search): LengthAwarePaginator
    {
        return $this->userRepository->paginateAdmins($perPage, $search);
    }

    /**
     * Toggle a user's active status.
     */
    public function toggleActive(User $user): User
    {
        $user = $this->userRepository->toggleActive($user);

        // A deactivated account must lose access it already holds, not just
        // be blocked at the next login.
        if (! $user->is_active) {
            $this->credentialRevocationService->revokeAll(
                $user,
                Auth::id() === $user->id ? session()->getId() : null,
            );
        }

        return $user;
    }

    /**
     * Toggle whether a user must update their data before they can authenticate
     * into any app other than the SSO admin panel itself.
     */
    public function toggleRequiresDataUpdate(User $user): User
    {
        return $this->userRepository->toggleRequiresDataUpdate($user);
    }

    /**
     * Add a user to a group.
     */
    public function addToGroup(User $user, int $groupId): void
    {
        $this->userRepository->attachGroup($user, $groupId);
    }

    /**
     * Remove a user from a group.
     */
    public function removeFromGroup(User $user, int $groupId): void
    {
        $this->userRepository->detachGroup($user, $groupId);

        $this->oauthClientService->revokeLostAccess($user);
    }

    /**
     * Resolve the authenticated user from the given request.
     */
    public function getFromToken(Request $request): User
    {
        return $request->user();
    }

    /**
     * Grant or revoke a user's SSO admin panel access via the admin role.
     * This never grants full Super Admin privileges.
     *
     * @throws SelfModificationException
     */
    public function toggleAdminAccess(User $user): User
    {
        if (Auth::id() === $user->id) {
            throw new SelfModificationException;
        }

        return $this->userRepository->toggleAdminAccess($user, AdminRole::Admin->value);
    }

    /**
     * Guard account-level actions (reset link, MFA reset, deactivation, edits)
     * against privilege escalation: only someone who can manage admin access
     * may act on a non-plain-user account, otherwise an admin or secretary
     * could reset a super admin's password/MFA and take the account over.
     *
     * @throws UnauthorizedRoleChangeException
     */
    public function assertCanManage(User $target, bool $allowSelf = false): void
    {
        if ($this->isPlainUser($target) || $this->canManageAdminAccess()) {
            return;
        }

        if ($allowSelf && Auth::id() === $target->id) {
            return;
        }

        throw new UnauthorizedRoleChangeException(__('messages.unauthorized_account_action'));
    }

    /**
     * A plain user in both places admin authority lives: the role column and
     * the spatie roles. toggleAdminAccess grants the spatie Admin role without
     * changing the column, and that role is what OAuth clients see as is_admin.
     */
    protected function isPlainUser(User $user): bool
    {
        return $user->role === UserRole::User
            && $user->roles()->pluck('name')->diff([UserRole::User->value])->isEmpty();
    }

    /**
     * Whether the authenticated user holds the permission that gates assigning
     * or changing the Admin and Super Admin roles.
     */
    protected function canManageAdminAccess(): bool
    {
        return (bool) Auth::user()?->can(AdminPermission::ManageAdminAccess->value);
    }
}
