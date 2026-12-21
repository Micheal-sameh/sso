<?php

namespace App\DTOs;

use App\Enums\ClientAccessMode;
use App\Enums\ServiceRole;
use Illuminate\Http\Request;

/**
 * Who may authenticate with an OAuth client: the access mode and the
 * stages, users or groups it targets.
 */
readonly class ClientAccessDTO
{
    /**
     * @param  int[]  $stageIds
     * @param  int[]  $userIds
     * @param  int[]  $groupIds
     * @param  int[]  $excludedUserIds
     * @param  int[]  $serviceIds
     * @param  ServiceRole|null  $serviceRole  limits 'service' access to one role; null = either
     */
    public function __construct(
        public ClientAccessMode $mode,
        public array $stageIds,
        public array $userIds,
        public array $groupIds,
        public array $excludedUserIds,
        public array $serviceIds = [],
        public ?ServiceRole $serviceRole = null,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            mode: ClientAccessMode::from($request->string('access_mode')->toString()),
            stageIds: array_map('intval', $request->array('stage_ids')),
            userIds: array_map('intval', $request->array('user_ids')),
            groupIds: array_map('intval', $request->array('group_ids')),
            excludedUserIds: array_map('intval', $request->array('excluded_user_ids')),
            serviceIds: array_map('intval', $request->array('service_ids')),
            serviceRole: ServiceRole::tryFrom($request->string('service_role')->toString()),
        );
    }

    /**
     * The ids that apply to each targeted mode: the chosen list for the
     * active mode, empty for the others.
     *
     * @return array{stage: int[], specific: int[], group: int[], all_except_users: int[], service: int[]}
     */
    public function activeIds(): array
    {
        return [
            'stage' => $this->uses(ClientAccessMode::Stage) ? $this->stageIds : [],
            'specific' => $this->uses(ClientAccessMode::Specific) ? $this->userIds : [],
            'group' => $this->uses(ClientAccessMode::Group) ? $this->groupIds : [],
            'all_except_users' => $this->mode === ClientAccessMode::AllExceptUsers ? $this->excludedUserIds : [],
            'service' => $this->uses(ClientAccessMode::Service) ? $this->serviceIds : [],
        ];
    }

    /** Whether the list for the given single-target mode applies: in that mode, or in 'selected', which combines them. */
    private function uses(ClientAccessMode $listMode): bool
    {
        return $this->mode === $listMode || $this->mode === ClientAccessMode::Selected;
    }

    /** The role limit, which only applies in 'service' mode. */
    public function activeServiceRole(): ?ServiceRole
    {
        return $this->uses(ClientAccessMode::Service) ? $this->serviceRole : null;
    }
}
