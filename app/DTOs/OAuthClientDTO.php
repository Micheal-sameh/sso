<?php

namespace App\DTOs;

use App\Enums\ClientGrantType;
use Illuminate\Http\Request;

readonly class OAuthClientDTO
{
    public function __construct(
        public string $name,
        public string $redirect,
        public ClientSiteDTO $site,
        public bool $isInternal,
        public bool $isPublicClient,
        public ClientGrantType $grantType,
        public ClientAccessDTO $access,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            name: $request->string('name')->toString(),
            redirect: $request->string('redirect')->toString(),
            site: ClientSiteDTO::fromRequest($request),
            isInternal: $request->boolean('is_internal'),
            isPublicClient: $request->boolean('is_public_client'),
            grantType: ClientGrantType::from($request->string('grant_type')->toString() ?: ClientGrantType::AuthorizationCode->value),
            access: ClientAccessDTO::fromRequest($request),
        );
    }
}
