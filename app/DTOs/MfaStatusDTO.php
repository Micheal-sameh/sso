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
    ) {}

    public static function fromUser(User $user): self
    {
        $enabled = $user->mfa?->is_enabled ?? false;

        return new self(
            enabled: $enabled,
            enabledAt: $enabled ? $user->mfa->updated_at?->format('d M Y, H:i') : null,
            recoveryCodesRemaining: $enabled ? count($user->mfa->recovery_codes ?? []) : null,
            recoveryCodesTotal: MfaService::RECOVERY_CODE_COUNT,
        );
    }
}
