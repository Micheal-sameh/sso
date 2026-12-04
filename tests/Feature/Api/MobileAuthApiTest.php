<?php

namespace Tests\Feature\Api;

use Tests\MysqlFeatureTestCase;

/**
 * First-party mobile login (/api/auth/*): membership code + password,
 * an optional MFA step, and token revocation on logout.
 */
class MobileAuthApiTest extends MysqlFeatureTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // createToken() mints through the personal-access client.
        $this->firstPartyClient();
    }

    public function test_login_rejects_invalid_input(): void
    {
        $this->postJson('/api/auth/login', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['membership_code', 'password']);

        $this->postJson('/api/auth/login', ['membership_code' => 'X', 'password' => 'short'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('password');
    }

    public function test_login_rejects_wrong_credentials(): void
    {
        $user = $this->makeUser();

        $this->postJson('/api/auth/login', ['membership_code' => $user->membership_code, 'password' => 'not-the-password'])
            ->assertUnauthorized()
            ->assertJsonMissingPath('token');
    }

    public function test_login_rejects_an_inactive_account(): void
    {
        $user = $this->makeUser(attributes: ['is_active' => false]);

        $this->postJson('/api/auth/login', ['membership_code' => $user->membership_code, 'password' => self::PASSWORD])
            ->assertUnauthorized();
    }

    public function test_login_issues_a_usable_token(): void
    {
        $user = $this->makeUser();

        $token = $this->postJson('/api/auth/login', ['membership_code' => $user->membership_code, 'password' => self::PASSWORD])
            ->assertOk()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonStructure(['token', 'device_token'])
            ->json('token');

        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('id', $user->id);
    }

    public function test_login_with_mfa_returns_a_challenge_instead_of_a_token(): void
    {
        $user = $this->makeUser();
        $this->enrolMfa($user);

        $this->postJson('/api/auth/login', ['membership_code' => $user->membership_code, 'password' => self::PASSWORD])
            ->assertOk()
            ->assertJsonPath('mfa_required', true)
            ->assertJsonStructure(['mfa_token'])
            ->assertJsonMissingPath('token');
    }

    public function test_mfa_verify_rejects_invalid_input_and_tokens(): void
    {
        $this->postJson('/api/auth/mfa/verify', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['mfa_token', 'code']);

        $this->postJson('/api/auth/mfa/verify', ['mfa_token' => 'forged', 'code' => '123456'])
            ->assertUnauthorized();
    }

    public function test_mfa_verify_exchanges_a_valid_code_for_a_token(): void
    {
        $user = $this->makeUser();
        $secret = $this->enrolMfa($user);
        $challenge = $this->postJson('/api/auth/login', ['membership_code' => $user->membership_code, 'password' => self::PASSWORD])
            ->json('mfa_token');

        $wrong = $this->currentOtp($secret) === '000000' ? '111111' : '000000';
        $this->postJson('/api/auth/mfa/verify', ['mfa_token' => $challenge, 'code' => $wrong])
            ->assertUnprocessable()
            ->assertJsonMissingPath('token');

        $this->postJson('/api/auth/mfa/verify', ['mfa_token' => $challenge, 'code' => $this->currentOtp($secret)])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonStructure(['token']);
    }

    public function test_logout_requires_a_token(): void
    {
        $this->postJson('/api/auth/logout')->assertUnauthorized();
    }

    public function test_logout_revokes_the_current_token(): void
    {
        $user = $this->makeUser();
        $token = $this->postJson('/api/auth/login', ['membership_code' => $user->membership_code, 'password' => self::PASSWORD])
            ->json('token');

        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
    }
}
