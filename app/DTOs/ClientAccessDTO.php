<?php

namespace App\DTOs;

use App\Enums\ClientAccessMode;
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
     */
    public function __construct(
        public ClientAccessMode $mode,
        public array $stageIds,
        public array $userIds,
        public array $groupIds,
        public array $excludedUserIds,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            mode: ClientAccessMode::from($request->string('access_mode')->toString()),
            stageIds: array_map('intval', $request->array('stage_ids')),
            userIds: array_map('intval', $request->array('user_ids')),
            groupIds: array_map('intval', $request->array('group_ids')),
            excludedUserIds: array_map('intval', $request->array('excluded_user_ids')),
        );
    }

    /**
     * The ids that apply to each targeted mode: the chosen list for the
     * active mode, empty for the others.
     *
     * @return array{stage: int[], specific: int[], group: int[], all_except_users: int[]}
     */
    public function activeIds(): array
    {
        return [
            'stage' => $this->mode === ClientAccessMode::Stage ? $this->stageIds : [],
            'specific' => $this->mode === ClientAccessMode::Specific ? $this->userIds : [],
            'group' => $this->mode === ClientAccessMode::Group ? $this->groupIds : [],
            'all_except_users' => $this->mode === ClientAccessMode::AllExceptUsers ? $this->excludedUserIds : [],
        ];
    }
}
