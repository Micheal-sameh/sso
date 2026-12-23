<?php

namespace App\Http\Controllers\Admin;

use App\DTOs\ServiceDTO;
use App\Enums\ServiceRole;
use App\Http\Controllers\BaseController;
use App\Http\Requests\ServiceRequest;
use App\Http\Requests\ServiceRoleRequest;
use App\Http\Traits\HandlesInertiaResponses;
use App\Models\Group;
use App\Models\Service;
use App\Models\Stage;
use App\Models\User;
use App\Repositories\Eloquent\UserRepository;
use App\Services\ServiceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class ServiceController extends BaseController
{
    use HandlesInertiaResponses;

    public function __construct(
        protected ServiceService $serviceService,
        protected UserRepository $userRepository,
    ) {}

    private const PER_PAGE = 24;

    public function index(Request $request): Response
    {
        $search = trim($request->string('search')->toString()) ?: null;

        return $this->inertia('Admin/Services/Index', [
            'services' => $this->serviceService->paginate(self::PER_PAGE, $search),
            'totals' => $this->serviceService->totals(),
            'filters' => ['search' => $search ?? ''],
        ]);
    }

    public function show(Service $service): Response
    {
        $roles = $service->users()->pluck('service_user.role', 'users.id');

        $users = $this->userRepository->allLite()
            ->load('groups:id')
            ->map(fn ($user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'membership_code' => $user->membership_code,
                'stage_id' => $user->stage_id,
                'group_ids' => $user->groups->pluck('id')->values(),
                'role' => $roles->get($user->id),
            ])
            ->values();

        return $this->inertia('Admin/Services/Show', [
            'service' => $service,
            'users' => $users,
            'stages' => Stage::query()->orderBy('name')->get(['id', 'name']),
            'groups' => Group::query()->orderBy('name')->get(['id', 'name']),
            'servants_count' => $roles->filter(fn ($role) => $role === ServiceRole::Servant->value)->count(),
            'students_count' => $roles->filter(fn ($role) => $role === ServiceRole::Student->value)->count(),
        ]);
    }

    public function store(ServiceRequest $request): RedirectResponse
    {
        $this->serviceService->create(ServiceDTO::fromRequest($request));

        return $this->redirectRoute('admin.services.index', __('messages.service_created'));
    }

    public function update(Service $service, ServiceRequest $request): RedirectResponse
    {
        $this->serviceService->update($service, ServiceDTO::fromRequest($request));

        return $this->redirectRoute('admin.services.index', __('messages.service_updated'));
    }

    public function destroy(Service $service): RedirectResponse
    {
        $this->authorize('delete', $service);

        $this->serviceService->delete($service);

        return $this->redirectBack(__('messages.service_deleted'), 'success');
    }

    public function assign(User $user, Service $service, ServiceRoleRequest $request): RedirectResponse
    {
        $this->authorize('manage', $user);

        $this->serviceService->assign($service, $user, ServiceRole::from($request->validated('role')));

        return $this->redirectBack(__('messages.service_role_set'), 'success');
    }

    public function unassign(User $user, Service $service): RedirectResponse
    {
        $this->authorize('manage', $user);

        $this->serviceService->unassign($service, $user);

        return $this->redirectBack(__('messages.removed_from_service'), 'success');
    }
}
