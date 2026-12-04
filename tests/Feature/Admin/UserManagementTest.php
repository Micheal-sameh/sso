<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\Stage;
use App\Models\User;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

class UserManagementTest extends MysqlFeatureTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
    }

    private function newUserPayload(array $overrides = []): array
    {
        return [
            'name' => 'New Member',
            'email' => 'new.member@example.com',
            'membership_code' => 'NEW-0001',
            'password' => 'a-strong-password',
            'password_confirmation' => 'a-strong-password',
            'role' => 'user',
            'stage_id' => Stage::factory()->create()->id,
            ...$overrides,
        ];
    }

    private function detailsPayload(User $user, array $overrides = []): array
    {
        return [
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role->value,
            'stage_id' => $user->stage_id,
            ...$overrides,
        ];
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $user = $this->makeUser();

        $this->get(route('admin.users.index'))->assertRedirect(route('login'));
        $this->patch(route('admin.users.toggle', $user))->assertRedirect(route('login'));

        $this->assertTrue($user->fresh()->is_active);
    }

    public function test_plain_user_is_signed_out_of_the_admin_panel(): void
    {
        $this->actingAsRole(UserRole::User);

        $this->get(route('admin.users.index'))->assertRedirect(route('login'));

        $this->assertGuest();
    }

    public function test_admin_can_browse_users(): void
    {
        $user = $this->makeUser(attributes: ['name' => 'Searchable Person']);
        $this->makeUser(attributes: ['name' => 'Someone Else']);
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('admin.users.index', ['search' => 'Searchable']))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Users/Index')
                ->has('users.data', 1)
                ->where('users.data.0.id', $user->id));

        $this->get(route('admin.users.create'))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Users/Create'));
        $this->get(route('admin.admins.index'))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Admins/Index'));
        $this->get(route('admin.users.show', $user))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Users/Show')->where('viewedUser.id', $user->id));
        $this->get(route('admin.users.edit', $user))->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Users/Edit')->where('viewedUser.id', $user->id));
    }

    public function test_unknown_user_returns_404(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('admin.users.show', 999999))->assertNotFound();
    }

    public function test_admin_can_create_a_plain_user(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.users.store'), $this->newUserPayload())
            ->assertRedirect(route('admin.users.index'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertDatabaseHas('users', ['membership_code' => 'NEW-0001', 'role' => 'user']);
    }

    public function test_store_rejects_invalid_input(): void
    {
        $existing = $this->makeUser();
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.users.store'), [])
            ->assertSessionHasErrors(['name', 'membership_code', 'password', 'role', 'stage_id']);

        $this->post(route('admin.users.store'), $this->newUserPayload([
            'email' => $existing->email,
            'membership_code' => $existing->membership_code,
            'password_confirmation' => 'mismatch',
            'role' => 'emperor',
            'stage_id' => 999999,
            'date_of_birth' => now()->addDay()->toDateString(),
            'gender' => 'other',
        ]))->assertSessionHasErrors(['email', 'membership_code', 'password', 'role', 'stage_id', 'date_of_birth', 'gender']);

        $this->assertDatabaseMissing('users', ['name' => 'New Member']);
    }

    public function test_admin_cannot_create_an_admin_account(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.users.create'))
            ->post(route('admin.users.store'), $this->newUserPayload(['role' => 'superadmin']))
            ->assertRedirect(route('admin.users.create'))
            ->assertSessionHas('flash.type', 'error');

        $this->assertDatabaseMissing('users', ['membership_code' => 'NEW-0001']);
    }

    public function test_super_admin_can_create_an_admin_account(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.users.store'), $this->newUserPayload(['role' => 'admin']))
            ->assertRedirect(route('admin.users.index'));

        $this->assertTrue(User::where('membership_code', 'NEW-0001')->sole()->hasRole('admin'));
    }

    public function test_admin_can_update_a_plain_users_details(): void
    {
        $user = $this->makeUser();
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.users.update', $user), $this->detailsPayload($user, ['name' => 'Renamed', 'phone' => '0100']))
            ->assertRedirect(route('admin.users.show', $user));

        $this->assertSame('Renamed', $user->fresh()->name);
    }

    public function test_update_rejects_invalid_input(): void
    {
        $user = $this->makeUser();
        $other = $this->makeUser();
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.users.update', $user), ['email' => $other->email, 'role' => 'x', 'stage_id' => 999999])
            ->assertSessionHasErrors(['name', 'email', 'role', 'stage_id']);
    }

    public function test_admin_cannot_edit_a_super_admin(): void
    {
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.users.edit', $superAdmin))
            ->put(route('admin.users.update', $superAdmin), $this->detailsPayload($superAdmin, ['name' => 'Hijacked']))
            ->assertSessionHas('flash.type', 'error');

        $this->assertNotSame('Hijacked', $superAdmin->fresh()->name);
    }

    public function test_admin_can_toggle_a_plain_user_but_not_a_super_admin(): void
    {
        $plain = $this->makeUser();
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.users.index'))->patch(route('admin.users.toggle', $plain))
            ->assertSessionHas('flash.type', 'success');
        $this->from(route('admin.users.index'))->patch(route('admin.users.toggle', $superAdmin))
            ->assertSessionHas('flash.type', 'error');

        $this->assertFalse($plain->fresh()->is_active);
        $this->assertTrue($superAdmin->fresh()->is_active);
    }

    public function test_bulk_status_skips_self_and_protected_accounts(): void
    {
        $plain = $this->makeUser();
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        $admin = $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.users.index'))
            ->post(route('admin.users.bulk-status'), ['ids' => [$plain->id, $superAdmin->id, $admin->id], 'active' => false])
            ->assertSessionHas('flash.type', 'success');

        $this->assertFalse($plain->fresh()->is_active);
        $this->assertTrue($superAdmin->fresh()->is_active);
        $this->assertTrue($admin->fresh()->is_active);
    }

    public function test_bulk_status_rejects_invalid_input(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.users.bulk-status'), [])->assertSessionHasErrors(['ids', 'active']);
        $this->post(route('admin.users.bulk-status'), ['ids' => ['abc', 1, 1], 'active' => 'maybe'])
            ->assertSessionHasErrors(['ids.0', 'ids.1', 'active']);
    }

    public function test_only_super_admin_can_toggle_admin_access(): void
    {
        $plain = $this->makeUser();

        $this->actingAsRole(UserRole::Admin);
        $this->patch(route('admin.users.toggle-admin-access', $plain))->assertForbidden();
        $this->assertFalse($plain->fresh()->hasRole('admin'));

        $this->actingAsRole(UserRole::SuperAdmin);
        $this->from(route('admin.users.show', $plain))
            ->patch(route('admin.users.toggle-admin-access', $plain))
            ->assertSessionHas('flash.type', 'success');
        $this->assertTrue($plain->fresh()->hasRole('admin'));
    }

    public function test_admin_can_generate_a_reset_link_for_a_plain_user_only(): void
    {
        $plain = $this->makeUser();
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);
        $this->actingAsRole(UserRole::Admin);

        $this->postJson(route('admin.users.reset-link', $plain))
            ->assertOk()
            ->assertJsonStructure(['link']);

        $this->postJson(route('admin.users.reset-link', $superAdmin))->assertForbidden();
    }

    public function test_admin_can_reset_a_plain_users_mfa(): void
    {
        $plain = $this->makeUser();
        $this->enrolMfa($plain);
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.users.show', $plain))
            ->post(route('admin.users.mfa.reset', $plain))
            ->assertSessionHas('flash.type', 'success');

        $this->assertFalse((bool) $plain->fresh()->mfa?->is_enabled);
    }

    public function test_admin_can_unlock_a_plain_users_login(): void
    {
        $plain = $this->makeUser();
        $this->actingAsRole(UserRole::Admin);

        $this->from(route('admin.users.show', $plain))
            ->post(route('admin.users.unlock-login', $plain))
            ->assertSessionHas('flash.type', 'success');
    }
}
