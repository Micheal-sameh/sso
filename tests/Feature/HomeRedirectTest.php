<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Stage;
use App\Models\User;
use App\Models\UserMfa;
use App\Services\MfaService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

/**
 * Where people land after signing in, and which pages guests can open.
 * Dashboard roles go to My Apps; plain "user" accounts go to the Welcome page,
 * because the dashboard would sign them straight back out.
 */
class HomeRedirectTest extends TestCase
{
    use RefreshDatabase;

    // Migrations use MySQL-only SQL: run against a throwaway MySQL database,
    // e.g. DB_CONNECTION=mysql DB_DATABASE=sso_test php artisan test.
    protected function setUp(): void
    {
        if (getenv('DB_CONNECTION') !== 'mysql') {
            $this->markTestSkipped('Requires a throwaway MySQL database.');
        }

        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
        $this->withoutVite();
        // No Turnstile key outside production: the captcha check is skipped.
        config([
            'services.turnstile.secret_key' => null,
            // Pages live under resources/ts/pages, not Inertia's default resources/js/Pages.
            'inertia.pages.paths' => [resource_path('ts/pages')],
        ]);
    }

    private function makeUser(UserRole $role): User
    {
        $stage = Stage::first() ?? Stage::create(['name' => 'Adult', 'code' => 'adult']);

        // fresh(): load the column defaults from the database, as a real request would.
        return User::factory()->create([
            'stage_id' => $stage->id,
            'role' => $role,
            'password' => 'correct-horse-battery',
        ])->fresh();
    }

    private function login(User $user)
    {
        return $this->post('/login', [
            'membership_code' => $user->membership_code,
            'password' => 'correct-horse-battery',
            'cf-turnstile-response' => 'test',
        ]);
    }

    public function test_admin_lands_on_my_apps_after_login(): void
    {
        $admin = $this->makeUser(UserRole::Admin);

        $this->login($admin)->assertRedirect(route('account.my-apps'));
        $this->assertAuthenticatedAs($admin);
    }

    public function test_plain_user_lands_on_welcome_after_login(): void
    {
        $user = $this->makeUser(UserRole::User);

        $this->login($user)->assertRedirect(route('welcome'));
        $this->assertAuthenticatedAs($user);
    }

    public function test_landing_page_after_mfa_depends_on_role(): void
    {
        foreach ([[UserRole::Admin, 'account.my-apps'], [UserRole::User, 'welcome']] as [$role, $home]) {
            $user = $this->makeUser($role);
            $secret = app(MfaService::class)->generateSecret();
            UserMfa::create(['user_id' => $user->id, 'secret' => $secret, 'is_enabled' => true, 'recovery_codes' => []]);

            $this->login($user)->assertRedirect(route('mfa.show'));

            $this->post('/mfa', ['code' => (new Google2FA)->getCurrentOtp($secret)])
                ->assertRedirect(route($home));
            $this->assertAuthenticatedAs($user);

            $this->post('/logout');
        }
    }

    public function test_landing_page_after_account_switch_depends_on_target_role(): void
    {
        $admin = $this->makeUser(UserRole::Admin);
        $user = $this->makeUser(UserRole::User);
        $remembered = fn (User ...$users) => collect($users)
            ->mapWithKeys(fn (User $u) => [$u->id => hash('sha256', $u->id.'|'.$u->password.'|'.$u->role->value.'|'.$u->getRawOriginal('credentials_revoked_at'))])
            ->all();

        $this->actingAs($admin->fresh())
            ->withSession(['remembered_accounts' => $remembered($admin, $user)])
            ->post('/accounts/switch', ['user_id' => $user->id])
            ->assertRedirect(route('welcome'));
        $this->assertAuthenticatedAs($user);

        $this->actingAs($user->fresh())
            ->withSession(['remembered_accounts' => $remembered($admin, $user)])
            ->post('/accounts/switch', ['user_id' => $admin->id])
            ->assertRedirect(route('account.my-apps'));
        $this->assertAuthenticatedAs($admin);
    }

    public function test_root_sends_dashboard_users_to_my_apps(): void
    {
        $this->actingAs($this->makeUser(UserRole::Admin))
            ->get('/')
            ->assertRedirect(route('account.my-apps'));
    }

    public function test_root_shows_welcome_to_guests_and_plain_users(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Welcome')->where('apps', []));

        $this->actingAs($this->makeUser(UserRole::User))
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Welcome'));
    }

    public function test_about_page_is_public(): void
    {
        $this->get('/about')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('About'));
    }

    public function test_plain_user_is_kept_out_of_the_dashboard(): void
    {
        $this->actingAs($this->makeUser(UserRole::User))
            ->get('/account/my-apps')
            ->assertRedirect();
        $this->assertGuest();
    }
}
