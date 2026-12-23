<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\Group;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

class GroupManagementTest extends MysqlFeatureTestCase
{
    public function test_guest_is_redirected_to_login(): void
    {
        $group = Group::factory()->create();

        $this->get(route('admin.groups.index'))->assertRedirect(route('login'));
        $this->delete(route('admin.groups.destroy', $group))->assertRedirect(route('login'));

        $this->assertModelExists($group);
    }

    public function test_plain_user_is_signed_out_of_the_admin_panel(): void
    {
        $this->actingAsRole(UserRole::User);

        $this->post(route('admin.groups.store'), ['name' => 'Choir'])->assertRedirect(route('login'));

        $this->assertGuest();
        $this->assertDatabaseMissing('groups', ['name' => 'Choir']);
    }

    public function test_secretary_can_list_and_view_groups(): void
    {
        $group = Group::factory()->create();
        $member = $this->makeUser();
        $group->users()->attach($member);
        $this->actingAsRole(UserRole::Secretary);

        $this->get(route('admin.groups.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Groups/Index'));

        $this->get(route('admin.groups.show', $group))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Groups/Show')
                ->where('group.id', $group->id)
                ->where('users', fn ($users) => collect($users)->firstWhere('id', $member->id)['is_member'] === true));
    }

    public function test_abbreviation_is_saved_and_optional(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.groups.store'), ['name' => 'Choir', 'abbreviation' => 'CH'])->assertRedirect(route('admin.groups.index'));
        $this->post(route('admin.groups.store'), ['name' => 'Ushers'])->assertRedirect(route('admin.groups.index'));
        $this->post(route('admin.groups.store'), ['name' => 'Long', 'abbreviation' => str_repeat('x', 21)])->assertSessionHasErrors('abbreviation');

        $this->assertDatabaseHas('groups', ['name' => 'Choir', 'abbreviation' => 'CH']);
        $this->assertDatabaseHas('groups', ['name' => 'Ushers', 'abbreviation' => null]);
    }

    public function test_admin_can_create_a_group(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.groups.store'), ['name' => 'Choir', 'description' => 'Sings'])
            ->assertRedirect(route('admin.groups.index'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertDatabaseHas('groups', ['name' => 'Choir', 'description' => 'Sings']);
    }

    public function test_store_rejects_missing_duplicate_and_oversized_fields(): void
    {
        Group::factory()->create(['name' => 'Choir']);
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.groups.store'), [])->assertSessionHasErrors('name');
        $this->post(route('admin.groups.store'), ['name' => 'Choir'])->assertSessionHasErrors('name');
        $this->post(route('admin.groups.store'), ['name' => 'Long', 'description' => str_repeat('a', 1001)])
            ->assertSessionHasErrors('description');

        $this->assertSame(1, Group::count());
    }

    public function test_admin_can_rename_a_group_keeping_its_own_name_unique(): void
    {
        $group = Group::factory()->create(['name' => 'Choir']);
        $other = Group::factory()->create(['name' => 'Scouts']);
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.groups.update', $group), ['name' => 'Choir', 'description' => 'Updated'])
            ->assertRedirect(route('admin.groups.index'));
        $this->assertSame('Updated', $group->fresh()->description);

        $this->put(route('admin.groups.update', $group), ['name' => $other->name])->assertSessionHasErrors('name');
    }

    public function test_admin_can_delete_a_group_of_plain_users(): void
    {
        $group = Group::factory()->create();
        $group->users()->attach($this->makeUser());
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.groups.index'))
            ->delete(route('admin.groups.destroy', $group))
            ->assertRedirect(route('admin.groups.index'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertModelMissing($group);
    }

    public function test_admin_cannot_delete_a_group_containing_a_super_admin(): void
    {
        $group = Group::factory()->create();
        $group->users()->attach($this->makeUser(UserRole::SuperAdmin));
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.groups.index'))
            ->delete(route('admin.groups.destroy', $group))
            ->assertSessionHas('flash.type', 'error');

        $this->assertModelExists($group);
    }
}
