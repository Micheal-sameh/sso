<?php

namespace App\Services;

use App\DTOs\ClientAccessDTO;
use App\DTOs\OAuthClientDTO;
use App\DTOs\UserDTO;
use App\Enums\ClientAccessMode;
use App\Enums\ClientGrantType;
use App\Jobs\NotifyClientLogoutJob;
use App\Jobs\NotifyClientUserUpdatedJob;
use App\Models\ClientMeta;
use App\Models\Token;
use App\Models\User;
use App\Repositories\Eloquent\ClientMetaRepository;
use App\Repositories\Eloquent\TokenRepository;
use App\Support\MediaFileName;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Laravel\Passport\ClientRepository;

class OAuthClientService
{
    public function __construct(
        protected ClientRepository $clientRepository,
        protected ClientMetaRepository $clientMetaRepository,
        protected TokenRepository $tokenRepository,
        protected ClientAccessService $clientAccessService,
        protected ClientClaimsService $clientClaimsService,
    ) {}

    /**
     * Sign a user out of every app they may no longer use.
     *
     * Access rules (stage, group, service, specific/excluded users) are only checked at
     * /oauth/authorize; a refresh token is not re-checked. So whenever a change
     * could take access away, revoke the user's tokens for each client whose
     * rules now exclude them and send that client its back-channel logout —
     * otherwise they'd stay signed in (refreshing indefinitely) despite it.
     *
     * @param  string|null  $onlyClientId  limit the check to one client
     * @return int number of clients the user was signed out of
     */
    public function revokeLostAccess(User $user, ?string $onlyClientId = null): int
    {
        $clientIds = Token::where('user_id', $user->id)
            ->where('revoked', false)
            ->when($onlyClientId !== null, fn ($query) => $query->where('client_id', $onlyClientId))
            ->distinct()
            ->pluck('client_id');

        // Group membership may have just changed; don't trust a cached relation.
        $user->unsetRelation('groups');
        $user->unsetRelation('services');

        $revoked = 0;

        foreach ($clientIds as $clientId) {
            $meta = $this->clientMetaRepository->findByClientId((string) $clientId);

            // No meta = no access rules (e.g. the first-party mobile client).
            if ($meta === null || $this->clientAccessService->userCanAccess($user, $meta)) {
                continue;
            }

            $this->tokenRepository->revokeAllForUserAndClient($user->id, (string) $clientId);
            $this->notifyClientLogout((string) $clientId, $user->id);
            $revoked++;
        }

        return $revoked;
    }

    /**
     * Register a new OAuth client and its associated metadata.
     */
    public function registerClient(OAuthClientDTO $dto): array
    {
        // Implicit-grant clients (e.g. Odoo's built-in OAuth login) are always
        // non-confidential per the OAuth2 spec: the token is returned directly
        // in the browser redirect fragment, so there's nowhere to keep a secret.
        $client = $dto->grant->grantType === ClientGrantType::Implicit
            ? $this->clientRepository->createImplicitGrantClient($dto->name, [$dto->grant->redirect])
            : $this->clientRepository->createAuthorizationCodeGrantClient(
                name: $dto->name,
                redirectUris: [$dto->grant->redirect],
                confidential: ! $dto->grant->isPublicClient,
            );

        $logoutSecret = $dto->site->logoutUri !== null ? Str::random(40) : null;

        $meta = $this->clientMetaRepository->create($client->id, $dto, $logoutSecret);

        if ($dto->site->appLogo !== null) {
            $meta->addMedia($dto->site->appLogo)
                ->usingFileName(MediaFileName::for($dto->site->appLogo, 'logo'))
                ->toMediaCollection('logo');
        }

        $this->syncAccess($client->id, $dto->access);

        return [
            'client' => $client,
            'meta' => $meta,
            'secret' => $client->plainSecret,
            'logoutSecret' => $logoutSecret,
        ];
    }

    /**
     * Update an existing OAuth client's registration details and access rules.
     *
     * @return array{meta: ClientMeta, logoutSecret: ?string} logoutSecret is set only when a
     *                                                        new one was just generated (i.e. logout_uri
     *                                                        was newly configured), so it can be revealed once.
     */
    public function updateClient(string $clientId, OAuthClientDTO $dto): array
    {
        $client = $this->clientRepository->find($clientId);

        abort_if($client === null, 404);

        $this->clientRepository->update($client, $dto->name, [$dto->grant->redirect]);

        $meta = $this->clientMetaRepository->findByClientId($clientId);

        abort_if($meta === null, 404);

        // Only mint a signing secret the first time a logout_uri is configured;
        // otherwise keep the existing one so previously-issued signatures stay valid.
        $newLogoutSecret = null;
        $logoutSecret = $meta->logout_secret;
        if ($dto->site->logoutUri === null) {
            $logoutSecret = null;
        } elseif ($logoutSecret === null) {
            $logoutSecret = $newLogoutSecret = Str::random(40);
        }

        $meta = $this->clientMetaRepository->update($meta, [
            'app_name' => $dto->name,
            'homepage_url' => $dto->site->homepageUrl,
            'logout_uri' => $dto->site->logoutUri,
            'logout_secret' => $logoutSecret,
            'is_internal' => $dto->isInternal,
            'access_mode' => $dto->access->mode,
            'service_role' => $dto->access->activeServiceRole(),
            'share_groups' => $dto->shareGroups,
            'share_services' => $dto->shareServices,
        ]);

        if ($dto->site->appLogo !== null) {
            $meta->addMedia($dto->site->appLogo)
                ->usingFileName(MediaFileName::for($dto->site->appLogo, 'logo'))
                ->toMediaCollection('logo');
        }

        $this->syncAccess($clientId, $dto->access);

        // The new rules may exclude people already signed in to this app.
        $holderIds = Token::where('client_id', $clientId)->where('revoked', false)->distinct()->pluck('user_id');

        User::whereIn('id', $holderIds)->each(
            fn (User $user) => $this->revokeLostAccess($user, $clientId),
        );

        return ['meta' => $meta, 'logoutSecret' => $newLogoutSecret];
    }

    /**
     * Revoke an OAuth client and all of its issued tokens.
     */
    public function revokeClient(string $clientId): void
    {
        $client = $this->clientRepository->find($clientId);

        if ($client !== null) {
            $client->forceFill(['revoked' => true])->save();
        }

        Token::where('client_id', $clientId)->update(['revoked' => true]);
    }

    /**
     * Paginate all registered clients with their metadata.
     */
    public function listAllClients(int $perPage = 20): LengthAwarePaginator
    {
        return $this->clientMetaRepository->listAll($perPage);
    }

    /**
     * All clients restricted to specific users, used to build the per-user access picker.
     *
     * @return Collection<int, ClientMeta>
     */
    public function listSpecificAccessClients(): Collection
    {
        return $this->clientMetaRepository->listByAccessMode(ClientAccessMode::Specific);
    }

    /**
     * Grant a single user access to a "specific users" client.
     */
    public function grantUserAccess(string $clientId, int $userId): void
    {
        $meta = $this->clientMetaRepository->findByClientId($clientId);

        abort_if($meta === null || $meta->access_mode !== ClientAccessMode::Specific, 404);

        $this->clientMetaRepository->attachUser($clientId, $userId);
    }

    /**
     * Revoke a single user's access to a "specific users" client.
     */
    public function revokeUserAccess(string $clientId, int $userId): void
    {
        $meta = $this->clientMetaRepository->findByClientId($clientId);

        abort_if($meta === null || $meta->access_mode !== ClientAccessMode::Specific, 404);

        $this->clientMetaRepository->detachUser($clientId, $userId);

        $this->tokenRepository->revokeAllForUserAndClient($userId, $clientId);

        $this->notifyClientLogout($clientId, $userId);
    }

    /**
     * Push a back-channel logout notification to a client app for a given
     * user, if that client has a logout webhook configured. Called after
     * revoking access (revokeUserAccess above) as well as after revoking an
     * individual token (see Admin\TokenController, Account\ConnectedAppsController,
     * Api\ConnectedAppsController) — any of those should end that user's
     * session on the client, not just mark the token revoked in this DB.
     */
    public function notifyClientLogout(string $clientId, int $userId): void
    {
        $meta = $this->clientMetaRepository->findByClientId($clientId);

        if ($meta === null || $meta->logout_uri === null || $meta->logout_secret === null) {
            return;
        }

        // Client apps key their local users by the OIDC "sub" claim (this
        // SSO's uuid, see UserDTO::toOidcArray()), not our internal integer id.
        $sub = User::where('id', $userId)->value('uuid');

        if ($sub !== null) {
            NotifyClientLogoutJob::dispatch($clientId, $sub, $meta->logout_uri, $meta->logout_secret);
        }
    }

    /**
     * Push a back-channel "user updated" notification to every client the user
     * has an active token with, so each client can refresh its locally-cached
     * copy of that user immediately instead of waiting for their next login.
     * Called after an admin edits a user's details (UserService::updateDetails).
     */
    public function notifyClientsUserUpdated(User $user): void
    {
        $tokensByClient = $this->tokenRepository->listForUser($user->id)->groupBy('client_id');

        if ($tokensByClient->isEmpty()) {
            return;
        }

        foreach ($tokensByClient as $clientId => $tokens) {
            $meta = $this->clientMetaRepository->findByClientId((string) $clientId);

            if ($meta === null || $meta->logout_uri === null || $meta->logout_secret === null) {
                continue;
            }

            // Same rules as /api/userinfo: the app's own data switches (groups,
            // services), and a third-party client only gets the claims covered
            // by the scopes the user granted it.
            $userInfo = $this->clientClaimsService->forClient($meta, $user);
            $payload = $meta->is_internal
                ? $userInfo
                : UserDTO::claimsForScopes($userInfo, $tokens->flatMap(fn ($token) => $token->scopes ?? [])->unique()->values()->all());

            NotifyClientUserUpdatedJob::dispatch((string) $clientId, $payload, $meta->logout_uri, $meta->logout_secret);
        }
    }

    /**
     * Store the client's access targets: the chosen ids for the active mode,
     * and clear the lists of every other mode.
     */
    private function syncAccess(string $clientId, ClientAccessDTO $access): void
    {
        $ids = $access->activeIds();

        $this->clientMetaRepository->syncStageAccess($clientId, $ids['stage']);
        $this->clientMetaRepository->syncUserAccess($clientId, $ids['specific']);
        $this->clientMetaRepository->syncGroupAccess($clientId, $ids['group']);
        $this->clientMetaRepository->syncServiceAccess($clientId, $ids['service']);
        $this->clientMetaRepository->syncExcludedUserAccess($clientId, $ids['all_except_users']);
    }
}
