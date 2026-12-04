<?php

namespace App\DTOs;

use App\Enums\AdminPermission;
use App\Enums\AdminRole;
use App\Enums\UserRole;
use App\Models\User;
use App\Services\MfaService;
use Carbon\Carbon;

readonly class UserDTO
{
    public function __construct(
        public int $id,
        public string $uuid,
        public string $membershipCode,
        public string $name,
        public ?string $email,
        public ?string $phone,
        public ?string $dateOfBirth,
        public ?string $gender,
        public ?string $avatar,
        public UserRole $role,
        public bool $is_active,
        public bool $requiresDataUpdate,
        public bool $isAdmin,
        public bool $mfaEnabled,
        public ?string $mfaEnabledAt,
        public ?int $mfaRecoveryCodesRemaining,
        public int $mfaRecoveryCodesTotal,
        public bool $canManageAdminAccess,
        public int $stageId,
        public string $stageName,
        public string $stageCode,
        public ?string $email_verified_at,
        public ?string $createdAt,
        public ?string $updatedAt,
        /** @var array<int, array{id: int, name: string}> */
        public array $groups,
        /** @var array{id: int, role: ?string, father: ?array{id: int, name: string}, mother: ?array{id: int, name: string}, children: array<int, array{id: int, name: string}>}|null */
        public ?array $family,
    ) {}

    public static function fromModel(User $user): self
    {
        $user->loadMissing('roles', 'stage', 'groups', 'mfa', 'family.father', 'family.mother', 'family.children');

        return new self(
            id: $user->id,
            uuid: $user->uuid,
            membershipCode: $user->membership_code,
            name: $user->name,
            email: $user->email,
            phone: $user->phone,
            dateOfBirth: $user->date_of_birth?->toDateString(),
            gender: $user->gender?->value,
            avatar: $user->avatar_url,
            role: $user->role,
            is_active: $user->is_active,
            requiresDataUpdate: $user->requires_data_update,
            isAdmin: $user->hasAnyRole([AdminRole::SuperAdmin->value, AdminRole::Admin->value]),
            mfaEnabled: $user->mfa?->is_enabled ?? false,
            mfaEnabledAt: $user->mfa?->is_enabled ? $user->mfa->updated_at?->format('d M Y, H:i') : null,
            mfaRecoveryCodesRemaining: $user->mfa?->is_enabled ? count($user->mfa->recovery_codes ?? []) : null,
            mfaRecoveryCodesTotal: MfaService::RECOVERY_CODE_COUNT,
            // Explicit guard: Spatie's permission check otherwise resolves against
            // whichever guard authenticated the current request (web vs api), but
            // every role/permission in this app was seeded under the "web" guard.
            // Without this, the same user gets canManageAdminAccess=false purely
            // because a request came in through the API instead of the browser.
            canManageAdminAccess: $user->hasPermissionTo(AdminPermission::ManageAdminAccess->value, 'web'),
            stageId: $user->stage_id,
            stageName: $user->stage->name,
            stageCode: $user->stage->code,
            email_verified_at: $user->email_verified_at?->toIso8601String(),
            createdAt: $user->created_at?->format('d M Y, H:i'),
            updatedAt: $user->updated_at?->format('d M Y, H:i'),
            groups: $user->groups->map(fn ($group) => ['id' => $group->id, 'name' => $group->name])->all(),
            family: $user->family === null ? null : [
                'id' => $user->family->id,
                'role' => $user->family_role?->value,
                'father' => $user->family->father === null ? null : ['id' => $user->family->father->id, 'name' => $user->family->father->name],
                'mother' => $user->family->mother === null ? null : ['id' => $user->family->mother->id, 'name' => $user->family->mother->name],
                'children' => $user->family->children->map(fn ($child) => ['id' => $child->id, 'name' => $child->name])->all(),
            ],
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
            // See fromModel() for why the guard is explicit.
            'can_manage_admin_access' => $user->hasPermissionTo(AdminPermission::ManageAdminAccess->value, 'web'),
        ];
    }

    /**
     * Full shape used for account views and admin screens.
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'membership_code' => $this->membershipCode,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'date_of_birth' => $this->dateOfBirth,
            'gender' => $this->gender,
            'avatar' => $this->avatar,
            'role' => $this->role->value,
            'is_active' => $this->is_active,
            'requires_data_update' => $this->requiresDataUpdate,
            'is_admin' => $this->isAdmin,
            'mfa_enabled' => $this->mfaEnabled,
            'mfa_enabled_at' => $this->mfaEnabledAt,
            'mfa_recovery_codes_remaining' => $this->mfaRecoveryCodesRemaining,
            'mfa_recovery_codes_total' => $this->mfaRecoveryCodesTotal,
            'can_manage_admin_access' => $this->canManageAdminAccess,
            'stage' => [
                'id' => $this->stageId,
                'name' => $this->stageName,
                'code' => $this->stageCode,
            ],
            'email_verified_at' => $this->email_verified_at ? Carbon::parse($this->email_verified_at)->format('d M Y, H:i') : null,
            'created_at' => $this->createdAt,
            'updated_at' => $this->updatedAt,
            'groups' => $this->groups,
            'family' => $this->family,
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
            'sub' => $this->uuid,
            'name' => $this->name,
            'email' => $this->email,
            'email_verified' => $this->email_verified_at !== null,
            'picture' => $this->avatar,
            'updated_at' => $this->email_verified_at,
            'phone_number' => $this->phone,
            'birthdate' => $this->dateOfBirth,
            'membership_code' => $this->membershipCode,
            'role' => $this->role->value,
            'is_active' => $this->is_active,
            'is_admin' => $this->isAdmin,
            'mfa_enabled' => $this->mfaEnabled,
            'stage' => [
                'id' => $this->stageId,
                'name' => $this->stageName,
                'code' => $this->stageCode,
            ],
            'groups' => $this->groups,
            'created_at' => $this->createdAt,
        ];
    }
}
