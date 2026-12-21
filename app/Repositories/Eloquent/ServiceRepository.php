<?php

namespace App\Repositories\Eloquent;

use App\Enums\ServiceRole;
use App\Models\Service;
use App\Models\User;
use Illuminate\Support\Collection;

class ServiceRepository
{
    /**
     * List all services ordered by name, with separate servant and student counts.
     */
    public function all(): Collection
    {
        return Service::withCount([
            'servants as servants_count',
            'students as students_count',
        ])->orderBy('name')->get();
    }

    public function create(array $data): Service
    {
        return Service::create($data);
    }

    public function update(Service $service, array $data): Service
    {
        $service->update($data);

        return $service->fresh();
    }

    /**
     * Delete a service. Its membership rows cascade-delete.
     */
    public function delete(Service $service): bool
    {
        return (bool) $service->delete();
    }

    /**
     * Put a user in a service with the given role, replacing any role they
     * already had there. Their other services are not touched.
     */
    public function assign(Service $service, User $user, ServiceRole $role): void
    {
        $service->users()->syncWithoutDetaching([$user->id => ['role' => $role->value]]);
    }

    public function unassign(Service $service, User $user): void
    {
        $service->users()->detach($user->id);
    }
}
