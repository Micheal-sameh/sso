<?php

namespace Tests\Feature\Account;

use App\Enums\UserRole;
use App\Models\Service;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

/**
 * The signed-in user's own account pages: profile, password, apps and MFA.
 */
class AccountTest extends MysqlFeatureTestCase
{
    private const NEW_PASSWORD = 'a-brand-new-password';

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get(route('account.show'))->assertRedirect(route('login'));
        $this->get(route('account.mfa'))->assertRedirect(route('login'));
        $this->post(route('account.password.update'), [])->assertRedirect(route('login'));
    }

    public function test_plain_user_can_see_their_identity_page(): void
    {
        $user = $this->actingAsRole(UserRole::User);

        $this->get(route('account.show'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Account/Show')
                ->where('user.id', $user->id));
    }

    public function test_identity_page_lists_the_users_services_with_their_role(): void
    {
        $user = $this->actingAsRole(UserRole::User);
        $service = Service::factory()->create(['name' => 'Prep']);
        $user->services()->attach($service->id, ['role' => 'servant']);
        Service::factory()->create();

        $this->get(route('account.show'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('services', 1)
                ->where('services.0.name', 'Prep')
                ->where('services.0.role', 'servant'));
    }

    public function test_plain_user_is_signed_out_of_the_dashboard(): void
    {
        $this->actingAsRole(UserRole::User);

        $this->get(route('account.my-apps'))->assertRedirect(route('login'));

        $this->assertGuest();
    }

    public function test_plain_user_can_still_reach_mfa_setup(): void
    {
        $this->actingAsRole(UserRole::User);

        $this->get(route('account.mfa'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Account/Mfa'));
    }

    public function test_admin_sees_their_account_pages(): void
    {
        $user = $this->actingAsRole(UserRole::Secretary);

        $this->get(route('account.show'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Account/Show')
                ->where('user.id', $user->id));

        $this->get(route('account.my-apps'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Account/MyApps'));

        $this->get(route('account.apps'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Account/Apps'));
    }

    public function test_dashboard_requires_mfa_when_it_is_mandatory(): void
    {
        config(['mfa.required' => true]);
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('account.show'))->assertRedirect(route('account.mfa'));
    }

    public function test_password_change_rejects_invalid_input(): void
    {
        $user = $this->actingAsRole(UserRole::Admin);

        $this->post(route('account.password.update'), [])
            ->assertSessionHasErrors(['current_password', 'password']);

        $this->post(route('account.password.update'), [
            'current_password' => 'not-my-password',
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => 'different',
        ])->assertSessionHasErrors(['current_password', 'password']);

        $this->assertTrue(Hash::check(self::PASSWORD, $user->fresh()->password));
    }

    public function test_user_can_change_their_password(): void
    {
        $user = $this->actingAsRole(UserRole::Admin);

        $this->post(route('account.password.update'), [
            'current_password' => self::PASSWORD,
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ])->assertRedirect(route('account.show'));

        $this->assertTrue(Hash::check(self::NEW_PASSWORD, $user->fresh()->password));
    }

    public function test_password_change_needs_the_mfa_code_once_enrolled(): void
    {
        $user = $this->actingAsRole(UserRole::Admin);
        $secret = $this->enrolMfa($user);
        $payload = [
            'current_password' => self::PASSWORD,
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ];

        $this->post(route('account.password.update'), $payload)->assertSessionHasErrors('code');
        $this->assertTrue(Hash::check(self::PASSWORD, $user->fresh()->password));

        $this->post(route('account.password.update'), [...$payload, 'code' => $this->currentOtp($secret)])
            ->assertRedirect(route('account.show'));
        $this->assertTrue(Hash::check(self::NEW_PASSWORD, $user->fresh()->password));
    }

    public function test_user_can_revoke_their_own_connected_app(): void
    {
        Bus::fake();
        $user = $this->actingAsRole(UserRole::Admin);
        $tokenId = $this->issueAccessToken($user);

        $this->from(route('account.apps'))
            ->delete(route('account.apps.revoke', $tokenId))
            ->assertRedirect(route('account.apps'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertTrue((bool) DB::table('oauth_access_tokens')->where('id', $tokenId)->value('revoked'));
    }

    public function test_another_users_token_looks_missing(): void
    {
        $tokenId = $this->issueAccessToken($this->makeUser());
        $this->actingAsRole(UserRole::Admin);

        $this->delete(route('account.apps.revoke', $tokenId))->assertNotFound();

        $this->assertFalse((bool) DB::table('oauth_access_tokens')->where('id', $tokenId)->value('revoked'));
    }

    public function test_user_can_enrol_in_mfa(): void
    {
        $user = $this->actingAsRole(UserRole::Admin);

        $this->post(route('account.mfa.enable'))->assertRedirect(route('account.mfa'));
        $secret = session('mfa_setup_secret');
        $this->assertNotNull($secret);

        $this->post(route('account.mfa.confirm'), ['code' => 'nope'])->assertSessionHasErrors('code');

        $this->post(route('account.mfa.confirm'), ['code' => $this->currentOtp($secret)])
            ->assertRedirect(route('account.mfa'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertTrue((bool) $user->fresh()->mfa->is_enabled);
    }

    public function test_user_can_disable_mfa_only_with_a_valid_code(): void
    {
        $user = $this->actingAsRole(UserRole::Admin);
        $secret = $this->enrolMfa($user);

        $wrong = $this->currentOtp($secret) === '000000' ? '111111' : '000000';
        $this->from(route('account.mfa'))
            ->post(route('account.mfa.disable'), ['code' => $wrong])
            ->assertSessionHas('flash.type', 'error');
        $this->assertTrue((bool) $user->fresh()->mfa->is_enabled);

        $this->post(route('account.mfa.disable'), ['code' => $this->currentOtp($secret)])
            ->assertRedirect(route('account.mfa'));
        $this->assertFalse((bool) $user->fresh()->mfa?->is_enabled);
    }
}
