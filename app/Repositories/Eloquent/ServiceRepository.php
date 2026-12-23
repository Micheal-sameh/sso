<?php

namespace App\Repositories\Eloquent;

use App\Enums\ServiceRole;
use App\Models\Service;
use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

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

    /**
     * One page of services ordered by name with servant and student counts,
     * optionally filtered by a search term on name, abbreviation or description.
     */
    public function paginate(int $perPage, ?string $search = null): LengthAwarePaginator
    {
        $like = $search === null ? null : '%'.addcslashes($search, '%_\\').'%';

        return Service::withCount([
            'servants as servants_count',
            'students as students_count',
        ])
            ->when($search, fn ($query) => $query->where(
                fn ($q) => $q->where('name', 'like', $like)
                    ->orWhere('abbreviation', 'like', $like)
                    ->orWhere('description', 'like', $like)
            ))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Totals over every service (not just one page) for the summary strip.
     *
     * @return array{services: int, servants: int, students: int}
     */
    public function totals(): array
    {
        $roles = DB::table('service_user')->selectRaw('role, count(*) as total')->groupBy('role')->pluck('total', 'role');

        return [
            'services' => Service::count(),
            'servants' => (int) ($roles[ServiceRole::Servant->value] ?? 0),
            'students' => (int) ($roles[ServiceRole::Student->value] ?? 0),
        ];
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
