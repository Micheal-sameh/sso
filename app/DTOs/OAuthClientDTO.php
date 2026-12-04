<?php

namespace App\DTOs;

use App\Enums\ClientGrantType;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

readonly class OAuthClientDTO
{
    public function __construct(
        public string $name,
        public string $redirect,
        public ?string $homepageUrl,
        public ?string $logoutUri,
        public ?UploadedFile $appLogo,
        public bool $isInternal,
        public bool $isPublicClient,
        public ClientGrantType $grantType,
        public ClientAccessDTO $access,
    ) {}

    public static function fromRequest(Request $request): self
    {
        $appLogo = $request->file('app_logo');

        return new self(
            name: $request->string('name')->toString(),
            redirect: $request->string('redirect')->toString(),
            homepageUrl: $request->string('homepage_url')->toString() ?: null,
            logoutUri: $request->string('logout_uri')->toString() ?: null,
            appLogo: $appLogo instanceof UploadedFile ? $appLogo : null,
            isInternal: $request->boolean('is_internal'),
            isPublicClient: $request->boolean('is_public_client'),
            grantType: ClientGrantType::from($request->string('grant_type')->toString() ?: ClientGrantType::AuthorizationCode->value),
            access: ClientAccessDTO::fromRequest($request),
        );
    }
}
