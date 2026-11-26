<?php

namespace Tests\Feature;

use App\Enums\FamilyRole;
use App\Enums\UserRole;
use App\Models\Family;
use App\Models\Group;
use App\Models\Stage;
use App\Models\User;
use App\Services\FamilyService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

/**
 * Panel users without "manage admin access" (admins, secretaries) may act on
 * plain users only — never on admin-role accounts — for every per-user action.
 */
class AdminHierarchyTest extends TestCase
{
    use RefreshDatabase;

    /** See SecurityHardeningTest: the migrations need a throwaway MySQL database. */
    protected function setUp(): void
    {
        if (getenv('DB_CONNECTION') !== 'mysql') {
            $this->markTestSkipped('Requires a throwaway MySQL database (set DB_CONNECTION=mysql, DB_DATABASE=<test db>).');
        }

        parent::setUp();

        config(['mfa.required' => false]);
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    private function makeUser(UserRole $role = UserRole::User): User
    {
        $stage = Stage::first() ?? Stage::create(['name' => 'Adult', 'code' => 'adult']);
        $user = User::factory()->create(['stage_id' => $stage->id, 'role' => $role]);

        if ($role !== UserRole::User) {
            $user->assignRole($role->value);
        }

        // Reload so database defaults (e.g. requires_data_update) are populated.
        return $user->fresh();
    }

    private function family(): Family
    {
        return app(FamilyService::class)->create();
    }

    public function test_secretary_cannot_flag_a_super_admin_for_data_update(): void
    {
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);

        $this->actingAs($this->makeUser(UserRole::Secretary))
            ->patch(route('admin.users.toggle-requires-data-update', $superAdmin))
            ->assertRedirect();

        $this->assertFalse((bool) $superAdmin->fresh()->requires_data_update);
    }

    public function test_secretary_can_still_flag_a_plain_user_for_data_update(): void
    {
        $plain = $this->makeUser();

        $this->actingAs($this->makeUser(UserRole::Secretary))
            ->patch(route('admin.users.toggle-requires-data-update', $plain))
            ->assertRedirect();

        $this->assertTrue((bool) $plain->fresh()->requires_data_update);
    }

    public function test_admin_cannot_change_a_super_admins_groups(): void
    {
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        $kept = Group::create(['name' => 'Kept']);
        $other = Group::create(['name' => 'Other']);
        $superAdmin->groups()->attach($kept->id);

        $this->actingAs($this->makeUser(UserRole::Admin));

        $this->delete(route('admin.users.groups.detach', [$superAdmin, $kept]))->assertRedirect();
        $this->post(route('admin.users.groups.attach', [$superAdmin, $other]))->assertRedirect();

        $this->assertSame([$kept->id], $superAdmin->groups()->pluck('groups.id')->all());
    }

    public function test_secretary_can_still_change_a_plain_users_groups(): void
    {
        $plain = $this->makeUser();
        $group = Group::create(['name' => 'Choir']);

        $this->actingAs($this->makeUser(UserRole::Secretary))
            ->post(route('admin.users.groups.attach', [$plain, $group]))
            ->assertRedirect();

        $this->assertTrue($plain->groups()->whereKey($group->id)->exists());
    }

    public function test_secretary_cannot_change_a_super_admins_client_access(): void
    {
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        $this->actingAs($this->makeUser(UserRole::Secretary));

        // Rejected by the hierarchy check (redirect back with an error)
        // before the client is even looked up (which would 404).
        $this->post(route('admin.users.client-access.grant', [$superAdmin, 'no-such-client']))
            ->assertRedirect()
            ->assertSessionHas('flash.type', 'error');
        $this->delete(route('admin.users.client-access.revoke', [$superAdmin, 'no-such-client']))
            ->assertRedirect()
            ->assertSessionHas('flash.type', 'error');
    }

    public function test_secretary_cannot_move_a_super_admin_between_families(): void
    {
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        $family = $this->family();
        app(FamilyService::class)->addMember($family, $superAdmin, FamilyRole::Father);

        $this->actingAs($this->makeUser(UserRole::Secretary));

        $this->delete(route('admin.families.members.remove', [$family, $superAdmin]))->assertRedirect();
        $this->assertSame($family->id, $superAdmin->fresh()->family_id);

        $other = $this->family();
        $this->post(route('admin.families.members.add', $other), ['user_id' => $superAdmin->id, 'role' => 'father'])
            ->assertRedirect();
        $this->assertSame($family->id, $superAdmin->fresh()->family_id);
    }

    public function test_bulk_data_update_by_secretary_skips_admin_accounts(): void
    {
        $family = $this->family();
        $plain = $this->makeUser();
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        app(FamilyService::class)->addMember($family, $plain, FamilyRole::Child);
        app(FamilyService::class)->addMember($family, $superAdmin, FamilyRole::Father);

        $this->actingAs($this->makeUser(UserRole::Secretary));

        $this->post(route('admin.families.require-data-update.all'))->assertRedirect();
        $this->post(route('admin.families.require-data-update.one', $family))->assertRedirect();

        $this->assertTrue((bool) $plain->fresh()->requires_data_update);
        $this->assertFalse((bool) $superAdmin->fresh()->requires_data_update);
    }

    public function test_bulk_data_update_by_super_admin_flags_everyone(): void
    {
        $family = $this->family();
        $admin = $this->makeUser(UserRole::Admin);
        app(FamilyService::class)->addMember($family, $admin, FamilyRole::Father);

        $this->actingAs($this->makeUser(UserRole::SuperAdmin))
            ->post(route('admin.families.require-data-update.one', $family))
            ->assertRedirect();

        $this->assertTrue((bool) $admin->fresh()->requires_data_update);
    }

    protected function tearDown(): void
    {
        if ($this->app !== null) {
            Cache::flush();
        }

        parent::tearDown();
    }
}
