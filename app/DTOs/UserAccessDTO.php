<?php

namespace App\DTOs;

use App\Enums\AdminPermission;
use App\Enums\AdminRole;
use App\Enums\UserRole;
use App\Models\User;

/** What a user may do: their role, whether they can sign in, admin rights and MFA state. */
readonly class UserAccessDTO
{
    public function __construct(
        public UserRole $role,
        public bool $isActive,
        public bool $isAdmin,
        public bool $canManageAdminAccess,
        public MfaStatusDTO $mfa,
    ) {}

    public static function fromModel(User $user): self
    {
        return new self(
            role: $user->role,
            isActive: $user->is_active,
            isAdmin: $user->hasAnyRole([AdminRole::SuperAdmin->value, AdminRole::Admin->value]),
            // Explicit guard: Spatie's permission check otherwise resolves against
            // whichever guard authenticated the current request (web vs api), but
            // every role/permission in this app was seeded under the "web" guard.
            // Without this, the same user gets canManageAdminAccess=false purely
            // because a request came in through the API instead of the browser.
            canManageAdminAccess: $user->hasPermissionTo(AdminPermission::ManageAdminAccess->value, 'web'),
            mfa: MfaStatusDTO::fromUser($user),
        );
    }
}
