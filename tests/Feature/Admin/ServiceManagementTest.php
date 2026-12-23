<?php

namespace Tests\Feature\Admin;

use App\Enums\ServiceRole;
use App\Enums\UserRole;
use App\Models\Group;
use App\Models\Service;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

class ServiceManagementTest extends MysqlFeatureTestCase
{
    public function test_guest_is_redirected_to_login(): void
    {
        $service = Service::factory()->create();

        $this->get(route('admin.services.index'))->assertRedirect(route('login'));
        $this->delete(route('admin.services.destroy', $service))->assertRedirect(route('login'));

        $this->assertModelExists($service);
    }

    public function test_plain_user_is_signed_out_of_the_admin_panel(): void
    {
        $this->actingAsRole(UserRole::User);

        $this->post(route('admin.services.store'), ['name' => 'Sunday School'])->assertRedirect(route('login'));

        $this->assertGuest();
        $this->assertDatabaseMissing('services', ['name' => 'Sunday School']);
    }

    public function test_secretary_can_list_and_view_services_with_roles(): void
    {
        $service = Service::factory()->create();
        $servant = $this->makeUser();
        $student = $this->makeUser();
        $service->users()->attach($servant, ['role' => ServiceRole::Servant->value]);
        $service->users()->attach($student, ['role' => ServiceRole::Student->value]);
        $this->actingAsRole(UserRole::Secretary);

        $this->get(route('admin.services.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Services/Index')
                ->where('services.data.0.servants_count', 1)
                ->where('services.data.0.students_count', 1));

        $this->get(route('admin.services.show', $service))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Services/Show')
                ->where('service.id', $service->id)
                ->where('servants_count', 1)
                ->where('students_count', 1)
                ->where('users', fn ($users) => collect($users)->firstWhere('id', $servant->id)['role'] === 'servant'
                    && collect($users)->firstWhere('id', $student->id)['role'] === 'student'));
    }

    public function test_service_page_gives_users_their_stage_and_groups_for_filtering(): void
    {
        $service = Service::factory()->create();
        $group = Group::factory()->create();
        $user = $this->makeUser();
        $user->groups()->attach($group);
        $this->actingAsRole(UserRole::Secretary);

        $this->get(route('admin.services.show', $service))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('stages', fn ($stages) => collect($stages)->pluck('id')->contains($user->stage_id))
                ->where('groups', fn ($groups) => collect($groups)->pluck('id')->contains($group->id))
                ->where('users', function ($users) use ($user, $group) {
                    $row = collect($users)->firstWhere('id', $user->id);

                    return $row['stage_id'] === $user->stage_id && $row['group_ids'] === [$group->id] && $row['role'] === null;
                }));
    }

    public function test_user_page_lists_every_service_with_the_users_role_in_each(): void
    {
        $user = $this->makeUser();
        $servant = Service::factory()->create(['name' => 'Choir']);
        $student = Service::factory()->create(['name' => 'Sunday School']);
        $none = Service::factory()->create(['name' => 'Scouts']);
        $user->services()->attach($servant, ['role' => 'servant']);
        $user->services()->attach($student, ['role' => 'student']);
        $this->actingAsRole(UserRole::Secretary);

        $this->get(route('admin.users.show', $user))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Users/Show')
                ->where('services', fn ($services) => collect($services)->pluck('role', 'id')->all() == [
                    $servant->id => 'servant',
                    $student->id => 'student',
                    $none->id => null,
                ]));
    }

    public function test_the_list_is_paginated_24_at_a_time_with_totals_over_all_services(): void
    {
        Service::factory()->count(30)->create();
        Service::first()->users()->attach($this->makeUser(), ['role' => ServiceRole::Servant->value]);
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('admin.services.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Services/Index')
                ->where('services.total', 30)
                ->where('services.per_page', 24)
                ->has('services.data', 24)
                ->where('totals', ['services' => 30, 'servants' => 1, 'students' => 0]));

        $this->get(route('admin.services.index', ['page' => 2]))
            ->assertInertia(fn (AssertableInertia $page) => $page->has('services.data', 6));
    }

    public function test_the_list_can_be_searched_by_name_abbreviation_or_description(): void
    {
        Service::factory()->create(['name' => 'Kindergarten', 'abbreviation' => 'KG1', 'description' => 'Little ones']);
        Service::factory()->create(['name' => 'Youth', 'abbreviation' => 'YTH', 'description' => 'Teens']);
        $this->actingAsRole(UserRole::Admin);

        foreach (['Kinder', 'KG1', 'little'] as $term) {
            $this->get(route('admin.services.index', ['search' => $term]))
                ->assertInertia(fn (AssertableInertia $page) => $page
                    ->where('services.total', 1)
                    ->where('services.data.0.name', 'Kindergarten')
                    ->where('filters.search', $term)
                    ->where('totals.services', 2));
        }

        $this->get(route('admin.services.index', ['search' => '%']))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('services.total', 0));
    }

    public function test_abbreviation_is_saved_and_optional(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.services.store'), ['name' => 'Sunday School', 'abbreviation' => 'SS'])->assertRedirect(route('admin.services.index'));
        $this->post(route('admin.services.store'), ['name' => 'Choir'])->assertRedirect(route('admin.services.index'));
        $this->post(route('admin.services.store'), ['name' => 'Long', 'abbreviation' => str_repeat('x', 21)])->assertSessionHasErrors('abbreviation');

        $this->assertDatabaseHas('services', ['name' => 'Sunday School', 'abbreviation' => 'SS']);
        $this->assertDatabaseHas('services', ['name' => 'Choir', 'abbreviation' => null]);
    }

    public function test_admin_can_create_a_service(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.services.store'), ['name' => 'Sunday School', 'description' => 'Kids'])
            ->assertRedirect(route('admin.services.index'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertDatabaseHas('services', ['name' => 'Sunday School', 'description' => 'Kids']);
    }

    public function test_store_rejects_missing_duplicate_and_oversized_fields(): void
    {
        Service::factory()->create(['name' => 'Sunday School']);
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.services.store'), [])->assertSessionHasErrors('name');
        $this->post(route('admin.services.store'), ['name' => 'Sunday School'])->assertSessionHasErrors('name');
        $this->post(route('admin.services.store'), ['name' => 'Long', 'description' => str_repeat('a', 1001)])
            ->assertSessionHasErrors('description');

        $this->assertSame(1, Service::count());
    }

    public function test_admin_can_rename_a_service_keeping_its_own_name_unique(): void
    {
        $service = Service::factory()->create(['name' => 'Sunday School']);
        $other = Service::factory()->create(['name' => 'Choir']);
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.services.update', $service), ['name' => 'Sunday School', 'description' => 'Updated'])
            ->assertRedirect(route('admin.services.index'));
        $this->assertSame('Updated', $service->fresh()->description);

        $this->put(route('admin.services.update', $service), ['name' => $other->name])->assertSessionHasErrors('name');
    }

    public function test_user_can_be_servant_in_one_service_and_student_in_another(): void
    {
        $user = $this->makeUser();
        $first = Service::factory()->create();
        $second = Service::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.users.services.assign', [$user, $first]), ['role' => 'servant'])
            ->assertSessionHas('flash.type', 'success');
        $this->put(route('admin.users.services.assign', [$user, $second]), ['role' => 'student'])
            ->assertSessionHas('flash.type', 'success');

        $this->assertDatabaseHas('service_user', ['user_id' => $user->id, 'service_id' => $first->id, 'role' => 'servant']);
        $this->assertDatabaseHas('service_user', ['user_id' => $user->id, 'service_id' => $second->id, 'role' => 'student']);
        $this->assertSame(
            ['servant', 'student'],
            $user->services()->orderBy('services.id')->get()->pluck('pivot.role')->all(),
        );
    }

    public function test_assigning_again_changes_the_role_instead_of_adding_a_second_row(): void
    {
        $user = $this->makeUser();
        $service = Service::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.users.services.assign', [$user, $service]), ['role' => 'student']);
        $this->put(route('admin.users.services.assign', [$user, $service]), ['role' => 'servant']);

        $this->assertSame(1, $service->users()->count());
        $this->assertDatabaseHas('service_user', ['user_id' => $user->id, 'service_id' => $service->id, 'role' => 'servant']);
    }

    public function test_assign_rejects_a_missing_or_unknown_role(): void
    {
        $user = $this->makeUser();
        $service = Service::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.users.services.assign', [$user, $service]), [])->assertSessionHasErrors('role');
        $this->put(route('admin.users.services.assign', [$user, $service]), ['role' => 'teacher'])->assertSessionHasErrors('role');

        $this->assertSame(0, $service->users()->count());
    }

    public function test_admin_can_remove_a_user_from_a_service_without_touching_their_other_services(): void
    {
        $user = $this->makeUser();
        $first = Service::factory()->create();
        $second = Service::factory()->create();
        $user->services()->attach($first, ['role' => 'servant']);
        $user->services()->attach($second, ['role' => 'student']);
        $this->actingAsRole(UserRole::Admin);

        $this->delete(route('admin.users.services.unassign', [$user, $first]))
            ->assertSessionHas('flash.type', 'success');

        $this->assertDatabaseMissing('service_user', ['user_id' => $user->id, 'service_id' => $first->id]);
        $this->assertDatabaseHas('service_user', ['user_id' => $user->id, 'service_id' => $second->id]);
    }

    public function test_admin_cannot_assign_a_super_admin(): void
    {
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        $service = Service::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.users.services.assign', [$superAdmin, $service]), ['role' => 'servant'])
            ->assertSessionHas('flash.type', 'error');

        $this->assertSame(0, $service->users()->count());
    }

    public function test_deleting_a_service_removes_its_memberships_only(): void
    {
        $user = $this->makeUser();
        $service = Service::factory()->create();
        $kept = Service::factory()->create();
        $user->services()->attach($service, ['role' => 'servant']);
        $user->services()->attach($kept, ['role' => 'student']);
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.services.index'))
            ->delete(route('admin.services.destroy', $service))
            ->assertRedirect(route('admin.services.index'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertModelMissing($service);
        $this->assertDatabaseMissing('service_user', ['service_id' => $service->id]);
        $this->assertDatabaseHas('service_user', ['user_id' => $user->id, 'service_id' => $kept->id]);
        $this->assertModelExists($user);
    }

    public function test_admin_cannot_delete_a_service_containing_a_super_admin(): void
    {
        $service = Service::factory()->create();
        $service->users()->attach($this->makeUser(UserRole::SuperAdmin), ['role' => 'servant']);
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.services.index'))
            ->delete(route('admin.services.destroy', $service))
            ->assertSessionHas('flash.type', 'error');

        $this->assertModelExists($service);
    }
}
