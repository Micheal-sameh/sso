<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

/**
 * Web sign-in, the MFA challenge step that can follow it, and sign-out.
 */
class LoginTest extends MysqlFeatureTestCase
{
    private function credentials(string $membershipCode, string $password = self::PASSWORD): array
    {
        return [
            'membership_code' => $membershipCode,
            'password' => $password,
            'cf-turnstile-response' => 'test',
        ];
    }

    public function test_guest_sees_the_login_page(): void
    {
        $this->get(route('login'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Auth/Login'));
    }

    public function test_signed_in_user_is_sent_away_from_the_login_page(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('login'))->assertRedirect();
    }

    public function test_login_rejects_invalid_input(): void
    {
        $this->post('/login', [])
            ->assertSessionHasErrors(['membership_code', 'password', 'cf-turnstile-response']);

        $this->post('/login', ['membership_code' => 'X', 'password' => 'short', 'cf-turnstile-response' => 't'])
            ->assertSessionHasErrors('password');

        $this->assertGuest();
    }

    public function test_wrong_password_is_rejected(): void
    {
        $user = $this->makeUser(UserRole::Admin);

        $this->from(route('login'))
            ->post('/login', $this->credentials($user->membership_code, 'not-the-password'))
            ->assertRedirect(route('login'))
            ->assertSessionHas('flash.type', 'error');

        $this->assertGuest();
    }

    public function test_inactive_account_cannot_sign_in(): void
    {
        $user = $this->makeUser(UserRole::Admin, ['is_active' => false]);

        $this->from(route('login'))
            ->post('/login', $this->credentials($user->membership_code))
            ->assertSessionHas('flash.type', 'error');

        $this->assertGuest();
    }

    public function test_admin_signs_in_and_lands_on_my_apps(): void
    {
        $user = $this->makeUser(UserRole::Admin);

        $this->post('/login', $this->credentials($user->membership_code))
            ->assertRedirect(route('account.my-apps'));

        $this->assertAuthenticatedAs($user);
    }

    public function test_account_with_mfa_must_pass_the_challenge_first(): void
    {
        $user = $this->makeUser(UserRole::Admin);
        $this->enrolMfa($user);

        $this->post('/login', $this->credentials($user->membership_code))
            ->assertRedirect(route('mfa.show'))
            ->assertSessionHas('mfa_pending', true);

        $this->assertGuest();
    }

    public function test_mfa_challenge_is_unreachable_without_a_pending_login(): void
    {
        $this->get(route('mfa.show'))->assertRedirect(route('login'));
        $this->post(route('mfa.verify'), ['code' => '123456'])->assertRedirect(route('login'));
    }

    public function test_pending_mfa_login_is_kept_on_the_challenge_page(): void
    {
        $user = $this->makeUser(UserRole::Admin);
        $this->enrolMfa($user);
        $this->post('/login', $this->credentials($user->membership_code));

        $this->get(route('mfa.show'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Auth/Mfa'));

        $this->assertGuest();
    }

    public function test_mfa_challenge_rejects_malformed_and_wrong_codes(): void
    {
        $user = $this->makeUser(UserRole::Admin);
        $secret = $this->enrolMfa($user);
        $this->post('/login', $this->credentials($user->membership_code));

        $this->post(route('mfa.verify'), ['code' => 'abc'])->assertSessionHasErrors('code');

        $wrong = $this->currentOtp($secret) === '000000' ? '111111' : '000000';
        $this->from(route('mfa.show'))
            ->post(route('mfa.verify'), ['code' => $wrong])
            ->assertSessionHas('flash.type', 'error');

        $this->assertGuest();
    }

    public function test_correct_mfa_code_completes_the_login(): void
    {
        $user = $this->makeUser(UserRole::Admin);
        $secret = $this->enrolMfa($user);
        $this->post('/login', $this->credentials($user->membership_code));

        $this->post(route('mfa.verify'), ['code' => $this->currentOtp($secret)])
            ->assertRedirect(route('account.my-apps'));

        $this->assertAuthenticatedAs($user);
    }

    public function test_logout_requires_a_session(): void
    {
        $this->post(route('logout'))->assertRedirect(route('login'));
    }

    public function test_user_can_log_out(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('logout'))->assertRedirect(route('login'));

        $this->assertGuest();
    }

    public function test_locale_can_be_switched_to_a_supported_language_only(): void
    {
        $this->from(route('login'))
            ->post(route('locale.update', 'ar'))
            ->assertRedirect(route('login'))
            ->assertCookie('locale', 'ar');

        $this->post(route('locale.update', 'fr'))->assertNotFound();
    }

    public function test_oauth_authorize_rejects_a_malformed_request(): void
    {
        $this->get(route('oauth.authorize'))->assertStatus(400);
    }

    public function test_oauth_authorize_sends_guests_to_login(): void
    {
        $client = $this->thirdPartyClient();

        $this->get(route('oauth.authorize', [
            'client_id' => $client->getKey(),
            'redirect_uri' => 'https://third.example/callback',
            'response_type' => 'code',
            'scope' => 'openid',
            'state' => 'xyz',
        ]))->assertRedirect(route('login'));
    }
}
