<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Http\Middleware\EnsureMfaEnabled;
use App\Http\Responses\PasskeyLoginResponse;
use App\Models\Stage;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia;
use Laravel\Passkeys\Passkey;
use Laravel\Passkeys\Passkeys;
use Tests\TestCase;

/**
 * Passkey sign-in and management. The WebAuthn ceremony itself (browser
 * signature) is the package's job; these cover how this app wires it in:
 * who sees which passkeys, what a passkey sign-in counts as, and who may
 * not sign in with one.
 */
class PasskeyTest extends TestCase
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
        config([
            'mfa.required' => true,
            'inertia.pages.paths' => [resource_path('ts/pages')],
        ]);
    }

    private function makeUser(UserRole $role = UserRole::Admin, array $attributes = []): User
    {
        $stage = Stage::first() ?? Stage::create(['name' => 'Adult', 'code' => 'adult']);

        return User::factory()->create([
            'stage_id' => $stage->id,
            'role' => $role,
        ] + $attributes)->fresh();
    }

    private function passkeyFor(User $user, string $name = 'My iPhone'): Passkey
    {
        return Passkey::forceCreate([
            'user_id' => $user->id,
            'name' => $name,
            'credential_id' => bin2hex(random_bytes(16)),
            'credential' => ['type' => 'public-key'],
        ]);
    }

    public function test_security_page_lists_only_the_users_own_passkeys(): void
    {
        $user = $this->makeUser();
        $this->passkeyFor($user, 'My iPhone');
        $this->passkeyFor($this->makeUser(), 'Someone else');

        $this->actingAs($user)
            ->get(route('account.mfa'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Account/Mfa')
                ->has('passkeys', 1)
                ->where('passkeys.0.name', 'My iPhone'));
    }

    public function test_users_without_a_passkey_are_offered_the_set_up_prompt(): void
    {
        $this->actingAs($this->makeUser())
            ->get(route('account.mfa'))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('passkey_prompt', true));
    }

    public function test_users_with_a_passkey_are_not_prompted(): void
    {
        $user = $this->makeUser();
        $this->passkeyFor($user);

        $this->actingAs($user)
            ->get(route('account.mfa'))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('passkey_prompt', false));
    }

    public function test_guests_are_not_prompted(): void
    {
        $this->get(route('login'))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('passkey_prompt', false));
    }

    public function test_plain_app_users_can_reach_the_passkey_settings(): void
    {
        $this->actingAs($this->makeUser(UserRole::User))
            ->get(route('account.mfa'))
            ->assertOk();
    }

    public function test_a_user_can_remove_their_own_passkey(): void
    {
        $user = $this->makeUser();
        $passkey = $this->passkeyFor($user);

        $this->actingAs($user)->delete("/user/passkeys/{$passkey->id}")->assertRedirect();

        $this->assertDatabaseMissing('passkeys', ['id' => $passkey->id]);
    }

    public function test_a_user_cannot_remove_someone_elses_passkey(): void
    {
        $passkey = $this->passkeyFor($this->makeUser());

        $this->actingAs($this->makeUser())->delete("/user/passkeys/{$passkey->id}")->assertForbidden();

        $this->assertDatabaseHas('passkeys', ['id' => $passkey->id]);
    }

    public function test_guests_cannot_manage_passkeys(): void
    {
        $this->getJson('/user/passkeys/options')->assertUnauthorized();
    }

    public function test_login_options_are_offered_to_guests(): void
    {
        $this->getJson('/passkeys/login/options')
            ->assertOk()
            ->assertJsonStructure(['options' => ['challenge', 'rpId']]);
    }

    public function test_a_passkey_sign_in_satisfies_the_mfa_requirement_without_totp(): void
    {
        $admin = $this->makeUser();

        // Password-only session, no authenticator app: confined to MFA setup.
        $this->actingAs($admin)->get(route('account.my-apps'))->assertRedirect(route('account.mfa'));

        $this->actingAs($admin)
            ->withSession([EnsureMfaEnabled::PASSKEY_SESSION_KEY => $admin->id])
            ->get(route('account.my-apps'))
            ->assertOk();
    }

    public function test_a_remember_cookie_login_keeps_a_passkey_users_mfa_standing(): void
    {
        $user = $this->makeUser();
        $user->forceFill(['remember_token' => 'remember-token'])->save();
        $this->passkeyFor($user);

        $recaller = $user->id.'|remember-token|'.$user->getAuthPassword();
        $cookie = auth('web')->getRecallerName();

        // Session expired; only the remember cookie is left.
        $this->withCookie($cookie, $recaller)
            ->get(route('account.my-apps'))
            ->assertOk()
            ->assertSessionHas(EnsureMfaEnabled::PASSKEY_SESSION_KEY, $user->id);
    }

    public function test_a_remember_cookie_login_without_a_passkey_still_needs_mfa(): void
    {
        $user = $this->makeUser();
        $user->forceFill(['remember_token' => 'remember-token'])->save();

        $this->withCookie(auth('web')->getRecallerName(), $user->id.'|remember-token|'.$user->getAuthPassword())
            ->get(route('account.my-apps'))
            ->assertRedirect(route('account.mfa'));
    }

    public function test_the_passkey_marker_does_not_carry_over_to_another_account(): void
    {
        $first = $this->makeUser();
        $second = $this->makeUser();

        $this->actingAs($second)
            ->withSession([EnsureMfaEnabled::PASSKEY_SESSION_KEY => $first->id])
            ->get(route('account.my-apps'))
            ->assertRedirect(route('account.mfa'));
    }

    public function test_deactivated_accounts_cannot_sign_in_with_a_passkey(): void
    {
        $passkey = $this->passkeyFor($this->makeUser(attributes: ['is_active' => false]));

        $this->expectException(ValidationException::class);

        Passkeys::allowsLogin(Request::create('/passkeys/login', 'POST'), $passkey->load('user'));
    }

    public function test_active_accounts_may_sign_in_with_a_passkey(): void
    {
        $passkey = $this->passkeyFor($this->makeUser());

        $this->assertTrue(Passkeys::allowsLogin(Request::create('/passkeys/login', 'POST'), $passkey->load('user')));
    }

    public function test_signing_in_returns_to_the_app_that_asked_for_it(): void
    {
        Route::middleware('web')->post('/_test/passkey-login-response', fn (Request $request) => app(PasskeyLoginResponse::class)->toResponse($request));

        $user = $this->makeUser(UserRole::User);

        $this->actingAs($user)
            ->withSession(['url.intended' => 'http://localhost/oauth/authorize?client_id=1'])
            ->postJson('/_test/passkey-login-response')
            ->assertOk()
            ->assertJson(['redirect' => 'http://localhost/oauth/authorize?client_id=1'])
            ->assertSessionHas(EnsureMfaEnabled::PASSKEY_SESSION_KEY, $user->id);
    }

    public function test_signing_in_without_an_app_goes_to_the_users_home(): void
    {
        Route::middleware('web')->post('/_test/passkey-login-response', fn (Request $request) => app(PasskeyLoginResponse::class)->toResponse($request));

        $this->actingAs($this->makeUser(UserRole::User))
            ->postJson('/_test/passkey-login-response')
            ->assertOk()
            ->assertJson(['redirect' => route('welcome')]);
    }
}
