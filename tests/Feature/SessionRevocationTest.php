<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Models\Stage;
use App\Models\User;
use App\Services\CredentialRevocationService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

/**
 * Revoking a user's credentials must end their web sessions whatever the
 * session driver (these tests run on the array driver, where
 * CredentialRevocationService cannot delete sessions directly).
 */
class SessionRevocationTest extends TestCase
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
        $this->assertNotSame('database', config('session.driver'));
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    protected function tearDown(): void
    {
        if ($this->app !== null) {
            Cache::flush();
        }

        parent::tearDown();
    }

    private function signedInAdmin(): User
    {
        $stage = Stage::firstOrCreate(['code' => 'adult'], ['name' => 'Adult']);
        $admin = User::factory()->create(['stage_id' => $stage->id, 'role' => UserRole::Admin]);
        $admin->assignRole(UserRole::Admin->value);

        $this->actingAs($admin->fresh())->get(route('admin.users.index'))->assertOk();
        $this->assertNotNull(session(EnsureSessionIsCurrent::SIGNED_IN_AT));

        return $admin->fresh();
    }

    public function test_revocation_ends_an_existing_session_with_a_non_database_driver(): void
    {
        $admin = $this->signedInAdmin();

        app(CredentialRevocationService::class)->revokeAll($admin);

        // A real request reloads the user; the test guard keeps the old instance.
        $this->actingAs($admin->fresh());

        $this->get(route('admin.users.index'))->assertRedirect(route('login'));
        $this->assertGuest('web');
    }

    public function test_deactivation_ends_an_existing_session(): void
    {
        $admin = $this->signedInAdmin();

        $admin->forceFill(['is_active' => false])->save();
        $this->actingAs($admin->fresh());

        $this->get(route('admin.users.index'))->assertRedirect(route('login'));
        $this->assertGuest('web');
    }

    public function test_the_callers_own_session_survives_their_password_change(): void
    {
        $admin = $this->signedInAdmin();

        app(CredentialRevocationService::class)->revokeAll($admin, session()->getId());

        $this->get(route('admin.users.index'))->assertOk();
        $this->assertAuthenticatedAs($admin, 'web');
    }

    public function test_a_session_that_signs_in_after_the_revocation_is_unaffected(): void
    {
        $admin = $this->signedInAdmin();
        app(CredentialRevocationService::class)->revokeAll($admin);

        // Sign in again (fires the Login event, which re-stamps the session).
        auth('web')->login($admin->fresh());

        $this->get(route('admin.users.index'))->assertOk();
    }
}
