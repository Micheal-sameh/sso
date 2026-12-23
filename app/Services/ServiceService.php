<?php

namespace App\Services;

use App\DTOs\ServiceDTO;
use App\Enums\ServiceRole;
use App\Models\Service;
use App\Models\User;
use App\Repositories\Eloquent\ServiceRepository;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class ServiceService
{
    public function __construct(
        protected ServiceRepository $serviceRepository,
        protected OAuthClientService $oauthClientService,
    ) {}

    public function listAll(): Collection
    {
        return $this->serviceRepository->all();
    }

    public function paginate(int $perPage, ?string $search): LengthAwarePaginator
    {
        return $this->serviceRepository->paginate($perPage, $search);
    }

    /** @return array{services: int, servants: int, students: int} */
    public function totals(): array
    {
        return $this->serviceRepository->totals();
    }

    public function create(ServiceDTO $dto): Service
    {
        return $this->serviceRepository->create([
            'name' => $dto->name,
            'abbreviation' => $dto->abbreviation,
            'description' => $dto->description,
        ]);
    }

    public function update(Service $service, ServiceDTO $dto): Service
    {
        return $this->serviceRepository->update($service, [
            'name' => $dto->name,
            'abbreviation' => $dto->abbreviation,
            'description' => $dto->description,
        ]);
    }

    public function delete(Service $service): void
    {
        $members = $service->users()->get();

        $this->serviceRepository->delete($service);

        // Members may have reached service-restricted apps only through this service.
        $members->each(fn (User $user) => $this->oauthClientService->revokeLostAccess($user));
    }

    /**
     * Make the user a servant or a student in the service (changing the role
     * if they are already in it).
     */
    public function assign(Service $service, User $user, ServiceRole $role): void
    {
        $this->serviceRepository->assign($service, $user, $role);

        // Switching role can lose access to an app limited to servants or students.
        $this->oauthClientService->revokeLostAccess($user);
    }

    public function unassign(Service $service, User $user): void
    {
        $this->serviceRepository->unassign($service, $user);

        $this->oauthClientService->revokeLostAccess($user);
    }
}
