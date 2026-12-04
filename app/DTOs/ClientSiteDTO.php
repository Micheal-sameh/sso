<?php

namespace App\DTOs;

use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

/**
 * Where an OAuth client's own app lives and how it is shown: its homepage,
 * the back-channel logout endpoint we notify, and an uploaded logo.
 */
readonly class ClientSiteDTO
{
    public function __construct(
        public ?string $homepageUrl,
        public ?string $logoutUri,
        public ?UploadedFile $appLogo,
    ) {}

    public static function fromRequest(Request $request): self
    {
        $appLogo = $request->file('app_logo');

        return new self(
            homepageUrl: $request->string('homepage_url')->toString() ?: null,
            logoutUri: $request->string('logout_uri')->toString() ?: null,
            appLogo: $appLogo instanceof UploadedFile ? $appLogo : null,
        );
    }
}
