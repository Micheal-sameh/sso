<?php

namespace App\DTOs;

use App\Models\User;
use App\Services\MfaService;

readonly class MfaStatusDTO
{
    public function __construct(
        public bool $enabled,
        public ?string $enabledAt,
        public ?int $recoveryCodesRemaining,
        public int $recoveryCodesTotal,
        public ?string $method = null,
        public string $activeMethod = 'authenticator',
    ) {}

    public static function fromUser(User $user): self
    {
        $enrolled = $user->mfa?->is_enabled ?? false;

        return new self(
            // Email codes need no enrolment, so they count as on.
            enabled: $enrolled || $user->usesEmailMfa(),
            enabledAt: $enrolled ? $user->mfa->updated_at?->format('d M Y, H:i') : null,
            recoveryCodesRemaining: $enrolled ? count($user->mfa->recovery_codes ?? []) : null,
            recoveryCodesTotal: MfaService::RECOVERY_CODE_COUNT,
            method: $user->mfa_method?->value,
            activeMethod: $user->mfaMethod()->value,
        );
    }
}
