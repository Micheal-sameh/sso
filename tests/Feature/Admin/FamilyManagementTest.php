<?php

namespace Tests\Feature\Admin;

use App\Enums\FamilyRole;
use App\Enums\UserRole;
use App\Models\Family;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

class FamilyManagementTest extends MysqlFeatureTestCase
{
    public function test_guest_is_redirected_to_login(): void
    {
        $this->get(route('admin.families.index'))->assertRedirect(route('login'));
        $this->post(route('admin.families.store'))->assertRedirect(route('login'));

        $this->assertSame(0, Family::count());
    }

    public function test_plain_user_is_signed_out_of_the_admin_panel(): void
    {
        $this->actingAsRole(UserRole::User);

        $this->post(route('admin.families.store'))->assertRedirect(route('login'));

        $this->assertGuest();
        $this->assertSame(0, Family::count());
    }

    public function test_admin_can_list_families(): void
    {
        Family::factory()->count(2)->create();
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('admin.families.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Families/Index')
                ->where('totalFamilies', 2));
    }

    public function test_admin_can_create_a_family_and_is_sent_to_it(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $response = $this->post(route('admin.families.store'));

        $family = Family::sole();
        $response->assertRedirect(route('admin.families.show', $family));

        $this->get(route('admin.families.show', $family))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Families/Show')
                ->where('family.id', $family->id));
    }

    public function test_admin_can_add_and_remove_a_member(): void
    {
        $family = Family::factory()->create();
        $member = $this->makeUser();
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.families.show', $family))
            ->post(route('admin.families.members.add', $family), ['user_id' => $member->id, 'role' => 'father'])
            ->assertRedirect(route('admin.families.show', $family))
            ->assertSessionHas('flash.type', 'success');

        $member->refresh();
        $this->assertSame($family->id, $member->family_id);
        $this->assertSame(FamilyRole::Father, $member->family_role);

        $this->from(route('admin.families.show', $family))
            ->delete(route('admin.families.members.remove', [$family, $member]))
            ->assertSessionHas('flash.type', 'success');

        $this->assertNull($member->fresh()->family_id);
    }

    public function test_add_member_rejects_invalid_input(): void
    {
        $family = Family::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.families.members.add', $family), [])
            ->assertSessionHasErrors(['user_id', 'role']);
        $this->post(route('admin.families.members.add', $family), ['user_id' => 999999, 'role' => 'cousin'])
            ->assertSessionHasErrors(['user_id', 'role']);
    }

    public function test_admin_can_delete_a_family_of_plain_users(): void
    {
        $family = Family::factory()->create();
        $member = $this->makeUser(attributes: ['family_id' => $family->id, 'family_role' => FamilyRole::Child]);
        $this->actingAsRole(UserRole::Admin);

        $this->delete(route('admin.families.destroy', $family))
            ->assertRedirect(route('admin.families.index'));

        $this->assertModelMissing($family);
        $this->assertNull($member->fresh()->family_id);
    }

    public function test_admin_cannot_delete_a_family_containing_a_super_admin(): void
    {
        $family = Family::factory()->create();
        $this->makeUser(UserRole::SuperAdmin, ['family_id' => $family->id, 'family_role' => FamilyRole::Father]);
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.families.index'))
            ->delete(route('admin.families.destroy', $family))
            ->assertSessionHas('flash.type', 'error');

        $this->assertModelExists($family);
    }
}
