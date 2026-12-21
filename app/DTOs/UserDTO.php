<?php

namespace App\DTOs;

use App\Enums\AdminPermission;
use App\Enums\AdminRole;
use App\Models\User;
use Carbon\Carbon;

readonly class UserDTO
{
    public function __construct(
        public UserIdentityDTO $identity,
        public ProfileDTO $profile,
        public UserAccessDTO $access,
        public UserAffiliationsDTO $affiliations,
        public UserRecordDTO $record,
    ) {}

    public static function fromModel(User $user): self
    {
        $user->loadMissing('roles', 'stage', 'groups', 'mfa', 'family.father', 'family.mother', 'family.children');

        return new self(
            identity: UserIdentityDTO::fromModel($user),
            profile: ProfileDTO::fromModel($user),
            access: UserAccessDTO::fromModel($user),
            affiliations: UserAffiliationsDTO::fromModel($user),
            record: UserRecordDTO::fromModel($user),
        );
    }

    /**
     * Slim shape shared with every Inertia page (layouts, menus, admin
     * permission checks). Deliberately skips stage/groups/mfa/family so a
     * normal page view doesn't pay ~10 relation queries; pages that need the
     * full profile get toArray() from their own controller.
     *
     * @return array{id: int, name: string, email: ?string, membership_code: string, avatar: ?string, role: string, is_admin: bool, can_manage_admin_access: bool}
     */
    public static function sharedArray(User $user): array
    {
        $user->loadMissing('roles', 'media');

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'membership_code' => $user->membership_code,
            'avatar' => $user->avatar_url,
            'role' => $user->role->value,
            'is_admin' => $user->hasAnyRole([AdminRole::SuperAdmin->value, AdminRole::Admin->value]),
            // See UserAccessDTO::fromModel() for why the guard is explicit.
            'can_manage_admin_access' => $user->hasPermissionTo(AdminPermission::ManageAdminAccess->value, 'web'),
        ];
    }

    /**
     * Full shape used for account views and admin screens.
     */
    public function toArray(): array
    {
        return [
            'id' => $this->identity->id,
            'uuid' => $this->identity->uuid,
            'membership_code' => $this->identity->membershipCode,
            'name' => $this->identity->name,
            'email' => $this->profile->email,
            'phone' => $this->profile->phone,
            'date_of_birth' => $this->profile->dateOfBirth,
            'gender' => $this->profile->gender,
            'avatar' => $this->profile->avatar,
            'role' => $this->access->role->value,
            'is_active' => $this->access->isActive,
            'requires_data_update' => $this->record->requiresDataUpdate,
            'is_admin' => $this->access->isAdmin,
            'mfa_enabled' => $this->access->mfa->enabled,
            'mfa_enabled_at' => $this->access->mfa->enabledAt,
            'mfa_recovery_codes_remaining' => $this->access->mfa->recoveryCodesRemaining,
            'mfa_recovery_codes_total' => $this->access->mfa->recoveryCodesTotal,
            'mfa_method' => $this->access->mfa->method,
            'mfa_method_active' => $this->access->mfa->activeMethod,
            'can_manage_admin_access' => $this->access->canManageAdminAccess,
            'stage' => $this->affiliations->stage->toArray(),
            'email_verified_at' => $this->record->emailVerifiedAt ? Carbon::parse($this->record->emailVerifiedAt)->format('d M Y, H:i') : null,
            'created_at' => $this->record->createdAt,
            'updated_at' => $this->record->updatedAt,
            'groups' => $this->affiliations->groups,
            'family' => $this->affiliations->family,
        ];
    }

    /**
     * OIDC claims each consentable scope releases, matching what the consent
     * screen tells the user (OAuthScope::description). `sub` is always sent.
     */
    public const OIDC_SCOPE_CLAIMS = [
        'profile' => ['name', 'picture', 'updated_at'],
        'email' => ['email', 'email_verified'],
        'membership' => ['membership_code'],
    ];

    /**
     * Reduce a toOidcArray() payload to the claims the granted scopes cover.
     * Used for third-party clients; internal clients receive the full array.
     *
     * @param  array<string, mixed>  $claims
     * @param  array<int, string>  $grantedScopes
     * @return array<string, mixed>
     */
    public static function claimsForScopes(array $claims, array $grantedScopes): array
    {
        $allowed = ['sub'];

        foreach (self::OIDC_SCOPE_CLAIMS as $scope => $scopeClaims) {
            if (in_array($scope, $grantedScopes, true)) {
                $allowed = [...$allowed, ...$scopeClaims];
            }
        }

        return array_intersect_key($claims, array_flip($allowed));
    }

    /**
     * Shape used by the /api/userinfo OIDC endpoint.
     */
    public function toOidcArray(): array
    {
        return [
            'sub' => $this->identity->uuid,
            'name' => $this->identity->name,
            'email' => $this->profile->email,
            'email_verified' => $this->record->emailVerifiedAt !== null,
            'picture' => $this->profile->avatar,
            'updated_at' => $this->record->emailVerifiedAt,
            'phone_number' => $this->profile->phone,
            'birthdate' => $this->profile->dateOfBirth,
            'membership_code' => $this->identity->membershipCode,
            'role' => $this->access->role->value,
            'is_active' => $this->access->isActive,
            'is_admin' => $this->access->isAdmin,
            'mfa_enabled' => $this->access->mfa->enabled,
            'stage' => $this->affiliations->stage->toArray(),
            'groups' => $this->affiliations->groups,
            'created_at' => $this->record->createdAt,
        ];
    }
}
