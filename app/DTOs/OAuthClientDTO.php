<?php

namespace App\DTOs;

use Illuminate\Http\Request;

readonly class OAuthClientDTO
{
    public function __construct(
        public string $name,
        public ClientGrantDTO $grant,
        public ClientSiteDTO $site,
        public bool $isInternal,
        public ClientAccessDTO $access,
        public bool $shareGroups = true,
        public bool $shareServices = false,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            name: $request->string('name')->toString(),
            grant: ClientGrantDTO::fromRequest($request),
            site: ClientSiteDTO::fromRequest($request),
            isInternal: $request->boolean('is_internal'),
            access: ClientAccessDTO::fromRequest($request),
            shareGroups: $request->boolean('share_groups', true),
            shareServices: $request->boolean('share_services'),
        );
    }
}
