<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\BaseController;
use App\Http\Requests\BirthdayTemplateRequest;
use App\Http\Traits\HandlesInertiaResponses;
use App\Models\BirthdayTemplate;
use App\Models\Group;
use App\Models\Stage;
use Illuminate\Http\RedirectResponse;
use Inertia\Response;

class BirthdayTemplateController extends BaseController
{
    use HandlesInertiaResponses;

    public function index(): Response
    {
        return $this->inertia('Admin/BirthdayTemplates/Index', [
            'templates' => BirthdayTemplate::query()
                ->with(['stage:id,name', 'group:id,name'])
                ->orderByDesc('priority')
                ->orderByDesc('id')
                ->get(),
            'stages' => Stage::query()->orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
            'groups' => Group::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(BirthdayTemplateRequest $request): RedirectResponse
    {
        BirthdayTemplate::create($request->validated());

        return $this->redirectRoute('admin.birthday-templates.index', __('messages.birthday_template_created'));
    }

    public function update(BirthdayTemplate $birthdayTemplate, BirthdayTemplateRequest $request): RedirectResponse
    {
        $birthdayTemplate->update($request->validated());

        return $this->redirectRoute('admin.birthday-templates.index', __('messages.birthday_template_updated'));
    }

    public function destroy(BirthdayTemplate $birthdayTemplate): RedirectResponse
    {
        $birthdayTemplate->delete();

        return $this->redirectRoute('admin.birthday-templates.index', __('messages.birthday_template_deleted'));
    }
}
