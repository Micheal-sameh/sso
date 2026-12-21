<?php

namespace App\Services;

use App\DTOs\ServiceDTO;
use App\Enums\ServiceRole;
use App\Models\Service;
use App\Models\User;
use App\Repositories\Eloquent\ServiceRepository;
use Illuminate\Support\Collection;

class ServiceService
{
    public function __construct(protected ServiceRepository $serviceRepository) {}

    public function listAll(): Collection
    {
        return $this->serviceRepository->all();
    }

    public function create(ServiceDTO $dto): Service
    {
        return $this->serviceRepository->create([
            'name' => $dto->name,
            'description' => $dto->description,
        ]);
    }

    public function update(Service $service, ServiceDTO $dto): Service
    {
        return $this->serviceRepository->update($service, [
            'name' => $dto->name,
            'description' => $dto->description,
        ]);
    }

    public function delete(Service $service): void
    {
        $this->serviceRepository->delete($service);
    }

    /**
     * Make the user a servant or a student in the service (changing the role
     * if they are already in it).
     */
    public function assign(Service $service, User $user, ServiceRole $role): void
    {
        $this->serviceRepository->assign($service, $user, $role);
    }

    public function unassign(Service $service, User $user): void
    {
        $this->serviceRepository->unassign($service, $user);
    }
}
