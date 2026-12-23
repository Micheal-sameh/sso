<?php

namespace App\Services;

use App\DTOs\UserDTO;
use App\Enums\UserClaim;
use App\Models\ClientMeta;
use App\Models\User;

/**
 * The OIDC claims one app receives about a user.
 *
 * Each app has its own list of user fields it is sent (ClientMeta::sharedClaims()),
 * chosen by an admin, so one app can get a user's services without their groups
 * and another only their name and membership code. `sub` is always sent. A
 * third-party app is additionally limited to the claims its token's scopes
 * cover (UserDTO::claimsForScopes), so a choice here can only send it less.
 */
class ClientClaimsService
{
    /**
     * @return array<string, mixed>
     */
    public function forClient(?ClientMeta $meta, User $user): array
    {
        $claims = UserDTO::fromModel($user)->toOidcArray();

        // No meta (e.g. the first-party mobile client) has no choice to apply: it keeps the full profile.
        if ($meta === null) {
            return $claims;
        }

        $shared = $meta->sharedClaims();

        if (in_array(UserClaim::Services->value, $shared, true)) {
            $claims['services'] = $this->services($user);
        }

        return array_intersect_key($claims, array_flip([...$shared, 'sub']));
    }

    /**
     * The services the user is in, with their role in each.
     *
     * @return array<int, array{id: int, name: string, abbreviation: ?string, role: string}>
     */
    private function services(User $user): array
    {
        $user->unsetRelation('services');

        return $user->services()
            ->orderBy('services.name')
            ->get()
            ->map(fn ($service) => [
                'id' => $service->id,
                'name' => $service->name,
                'abbreviation' => $service->abbreviation,
                'role' => $service->pivot->role,
            ])
            ->all();
    }
}
