<?php

namespace App\Http\Controllers\OAuth;

use App\DTOs\UserDTO;
use App\Enums\OAuthScope;
use App\Http\Controllers\BaseController;
use App\Http\Traits\HandlesApiResponses;
use App\Models\ClientMeta;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Passport\AccessToken;

class UserinfoController extends BaseController
{
    use HandlesApiResponses;

    /**
     * Release only what the user consented to: a third-party client gets the
     * claims its token's scopes cover (see UserDTO::OIDC_SCOPE_CLAIMS).
     * Internal clients skip the consent screen and are trusted with the full
     * profile (phone, birthdate, stage, groups, role, ...).
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $claims = UserDTO::fromModel($user)->toOidcArray();

        if ($this->isInternalClient($user->currentAccessToken())) {
            return $this->ok($claims);
        }

        $granted = array_values(array_filter(
            array_map(fn (OAuthScope $scope) => $scope->value, OAuthScope::cases()),
            fn (string $scope) => $user->tokenCan($scope),
        ));

        return $this->ok(UserDTO::claimsForScopes($claims, $granted));
    }

    private function isInternalClient(mixed $token): bool
    {
        $clientId = $token instanceof AccessToken
            ? $token->oauth_client_id
            : ($token->client_id ?? null);

        return $clientId !== null
            && (bool) ClientMeta::where('oauth_client_id', $clientId)->value('is_internal');
    }
}
