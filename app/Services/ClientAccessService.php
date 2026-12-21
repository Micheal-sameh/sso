<?php

namespace App\Services;

use App\Enums\ClientAccessMode;
use App\Models\ClientMeta;
use App\Models\User;
use Illuminate\Support\Collection;

class ClientAccessService
{
    /**
     * Active clients the user may authenticate with and that have a
     * homepage_url to send them to.
     *
     * @return Collection<int, ClientMeta>
     */
    public function accessibleClients(User $user): Collection
    {
        return ClientMeta::query()
            ->whereNotNull('homepage_url')
            ->whereHas('oauthClient', fn ($query) => $query->where('revoked', false))
            // Only this user's row matters for the allow/exclude checks, so don't
            // hydrate every listed user; 'media' avoids a query per app logo.
            ->with([
                'stages',
                'groups',
                'services',
                'media',
                'allowedUsers' => fn ($query) => $query->whereKey($user->id),
                'excludedUsers' => fn ($query) => $query->whereKey($user->id),
            ])
            ->orderBy('app_name')
            ->get()
            ->filter(fn (ClientMeta $meta): bool => $this->userCanAccess($user, $meta))
            ->values();
    }

    /**
     * Accessible clients shaped for the "your apps" lists (welcome page and
     * My Apps).
     *
     * @return Collection<int, array{id: string, name: string, logo: ?string, url: string}>
     */
    public function accessibleApps(User $user): Collection
    {
        return $this->accessibleClients($user)
            ->map(fn (ClientMeta $meta): array => [
                'id' => $meta->oauth_client_id,
                'name' => $meta->app_name,
                'logo' => $meta->app_logo_url,
                'url' => $meta->homepage_url,
            ])
            ->values();
    }

    /**
     * Determine whether the given user is allowed to authenticate with the
     * OAuth client described by the given metadata.
     */
    public function userCanAccess(User $user, ClientMeta $meta): bool
    {
        return match ($meta->access_mode) {
            ClientAccessMode::All => true,
            ClientAccessMode::Stage => $this->inChosenStage($user, $meta),
            ClientAccessMode::Specific => $this->isChosenUser($user, $meta),
            ClientAccessMode::Group => $this->inChosenGroup($user, $meta),
            ClientAccessMode::Service => $this->inChosenService($user, $meta),
            ClientAccessMode::AllExceptUsers => ! $meta->excludedUsers->contains('id', $user->id),
            // Stages, users, groups and services chosen together: matching any one is enough.
            ClientAccessMode::Selected => $this->inChosenStage($user, $meta)
                || $this->isChosenUser($user, $meta)
                || $this->inChosenGroup($user, $meta)
                || $this->inChosenService($user, $meta),
        };
    }

    private function inChosenStage(User $user, ClientMeta $meta): bool
    {
        return $meta->stages->contains('id', $user->stage_id);
    }

    private function isChosenUser(User $user, ClientMeta $meta): bool
    {
        return $meta->allowedUsers->contains('id', $user->id);
    }

    private function inChosenGroup(User $user, ClientMeta $meta): bool
    {
        return $user->loadMissing('groups')->groups
            ->pluck('id')
            ->intersect($meta->groups->pluck('id'))
            ->isNotEmpty();
    }

    /** In a chosen service, and in the role the app is limited to, if it is limited to one. */
    private function inChosenService(User $user, ClientMeta $meta): bool
    {
        return $user->loadMissing('services')->services
            ->whereIn('id', $meta->services->pluck('id'))
            ->when($meta->service_role !== null, fn (Collection $services) => $services->filter(
                fn ($service) => $service->pivot->role === $meta->service_role->value,
            ))
            ->isNotEmpty();
    }
}
