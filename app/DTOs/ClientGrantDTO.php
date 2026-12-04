<?php

namespace App\DTOs;

use App\Enums\ClientGrantType;
use Illuminate\Http\Request;

/**
 * How an OAuth client receives tokens: where we redirect back to, the grant
 * flow it uses, and whether it is a public (secretless) client.
 */
readonly class ClientGrantDTO
{
    public function __construct(
        public string $redirect,
        public ClientGrantType $grantType,
        public bool $isPublicClient,
    ) {}

    public static function fromRequest(Request $request): self
    {
        return new self(
            redirect: $request->string('redirect')->toString(),
            grantType: ClientGrantType::from($request->string('grant_type')->toString() ?: ClientGrantType::AuthorizationCode->value),
            isPublicClient: $request->boolean('is_public_client'),
        );
    }
}
