<?php

namespace App\Services;

use App\DTOs\UserDTO;
use App\Models\ClientMeta;
use App\Models\User;

/**
 * The OIDC claims one app receives about a user.
 *
 * Each app has its own switches for the affiliations it is sent: `share_groups`
 * and `share_services`. So one app can get a user's services without their
 * groups, and another both. A third-party app is still limited to the claims
 * its token's scopes cover (UserDTO::claimsForScopes), which never include
 * groups or services.
 */
class ClientClaimsService
{
    /**
     * @return array<string, mixed>
     */
    public function forClient(?ClientMeta $meta, User $user): array
    {
        $claims = UserDTO::fromModel($user)->toOidcArray();

        // No meta (e.g. the first-party mobile client) keeps the default: groups, no services.
        if ($meta === null) {
            return $claims;
        }

        if (! $meta->share_groups) {
            unset($claims['groups']);
        }

        if ($meta->share_services) {
            $claims['services'] = $this->services($user);
        }

        return $claims;
    }

    /**
     * The services the user is in, with their role in each.
     *
     * @return array<int, array{id: int, name: string, role: string}>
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
                'role' => $service->pivot->role,
            ])
            ->all();
    }
}
