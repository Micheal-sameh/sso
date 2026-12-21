<?php

namespace App\DTOs;

use App\Enums\UserClaim;
use Illuminate\Http\Request;

readonly class OAuthClientDTO
{
    public function __construct(
        public string $name,
        public ClientGrantDTO $grant,
        public ClientSiteDTO $site,
        public bool $isInternal,
        public ClientAccessDTO $access,
        /** @var list<string>|null the user fields to send; null keeps the defaults */
        public ?array $sharedClaims = null,
    ) {}

    public static function fromRequest(Request $request): self
    {
        $isInternal = $request->boolean('is_internal');

        return new self(
            name: $request->string('name')->toString(),
            grant: ClientGrantDTO::fromRequest($request),
            site: ClientSiteDTO::fromRequest($request),
            isInternal: $isInternal,
            access: ClientAccessDTO::fromRequest($request),
            // An empty list does not survive a multipart form, so the form says when it chose one.
            // What the app must always get is added, whatever was sent.
            sharedClaims: $request->boolean('shared_claims_customized')
                ? UserClaim::withRequired(array_values($request->array('shared_claims')), $isInternal)
                : null,
        );
    }
}
