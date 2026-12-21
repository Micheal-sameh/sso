<?php

namespace App\Http\Controllers\OAuth;

use App\DTOs\UserDTO;
use App\Enums\OAuthScope;
use App\Http\Controllers\BaseController;
use App\Http\Traits\HandlesApiResponses;
use App\Models\ClientMeta;
use App\Services\ClientClaimsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Passport\AccessToken;

class UserinfoController extends BaseController
{
    use HandlesApiResponses;

    public function __construct(protected ClientClaimsService $clientClaimsService) {}

    /**
     * Release only what the user consented to: a third-party client gets the
     * claims its token's scopes cover (see UserDTO::OIDC_SCOPE_CLAIMS).
     * Internal clients skip the consent screen and are trusted with the full
     * profile (phone, birthdate, stage, role, ...), plus the groups and services
     * its own switches allow.
     *
     * `aud` (the OAuth client the token was issued to) is always added, after the
     * claim filtering: it is not user data, and a resource server needs it to
     * refuse a token that was issued to a different app.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $token = $user->currentAccessToken();
        $clientId = $this->clientId($token);
        $meta = $clientId === null ? null : ClientMeta::where('oauth_client_id', $clientId)->first();
        // What this app is sent: its own switches for groups and services applied.
        $claims = $this->clientClaimsService->forClient($meta, $user);

        if ($meta?->is_internal) {
            return $this->ok($this->withAudience($claims, $clientId));
        }

        $granted = array_values(array_filter(
            array_map(fn (OAuthScope $scope) => $scope->value, OAuthScope::cases()),
            fn (string $scope) => $user->tokenCan($scope),
        ));

        return $this->ok($this->withAudience(UserDTO::claimsForScopes($claims, $granted), $clientId));
    }

    private function clientId(mixed $token): ?string
    {
        $clientId = $token instanceof AccessToken
            ? $token->oauth_client_id
            : ($token->client_id ?? null);

        return $clientId === null ? null : (string) $clientId;
    }

    /**
     * @param  array<string, mixed>  $claims
     * @return array<string, mixed>
     */
    private function withAudience(array $claims, ?string $clientId): array
    {
        return $clientId === null ? $claims : [...$claims, 'aud' => $clientId];
    }
}
