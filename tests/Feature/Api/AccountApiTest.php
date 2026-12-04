<?php

namespace Tests\Feature\Api;

use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Passport\Passport;
use Tests\MysqlFeatureTestCase;

/**
 * Bearer-token account management (/api/me, /api/security*, /api/connected-apps*)
 * and the OIDC userinfo endpoint. Third-party token rejection is covered in
 * TokenAudienceTest.
 */
class AccountApiTest extends MysqlFeatureTestCase
{
    private const NEW_PASSWORD = 'a-brand-new-password';

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();
        $this->getJson('/api/security')->assertUnauthorized();
        $this->postJson('/api/security/mfa/enable')->assertUnauthorized();
        $this->postJson('/api/security/password')->assertUnauthorized();
        $this->getJson('/api/connected-apps')->assertUnauthorized();
        $this->deleteJson('/api/connected-apps/abc')->assertUnauthorized();
        $this->getJson('/api/userinfo')->assertUnauthorized();
    }

    public function test_me_returns_the_profile(): void
    {
        $user = $this->makeUser();
        Passport::actingAs($user, [], 'api', $this->firstPartyClient());

        $this->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('membership_code', $user->membership_code);
    }

    public function test_profile_endpoints_require_mfa_when_it_is_mandatory(): void
    {
        config(['mfa.required' => true]);
        Passport::actingAs($this->makeUser(), [], 'api', $this->firstPartyClient());

        $this->getJson('/api/me')->assertForbidden()->assertJsonPath('mfa_setup_required', true);
        // MFA setup itself stays reachable so the user can comply.
        $this->getJson('/api/security')->assertOk();
    }

    public function test_mfa_enable_returns_a_setup_token(): void
    {
        Passport::actingAs($this->makeUser(), [], 'api', $this->firstPartyClient());

        $this->postJson('/api/security/mfa/enable')
            ->assertOk()
            ->assertJsonStructure(['setup_token', 'secret', 'qr_code_svg']);
    }

    public function test_mfa_confirm_rejects_invalid_input_and_tampered_tokens(): void
    {
        Passport::actingAs($this->makeUser(), [], 'api', $this->firstPartyClient());

        $this->postJson('/api/security/mfa/confirm', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['setup_token', 'code']);

        $this->postJson('/api/security/mfa/confirm', ['setup_token' => 'tampered', 'code' => '123456'])
            ->assertUnprocessable()
            ->assertJsonPath('message', __('messages.mfa_setup_session_expired'));
    }

    public function test_mfa_disable_needs_a_valid_code(): void
    {
        $user = $this->makeUser();
        $secret = $this->enrolMfa($user);
        Passport::actingAs($user, [], 'api', $this->firstPartyClient());

        $this->postJson('/api/security/mfa/disable', [])->assertJsonValidationErrors('code');

        $wrong = $this->currentOtp($secret) === '000000' ? '111111' : '000000';
        $this->postJson('/api/security/mfa/disable', ['code' => $wrong])->assertUnprocessable();
        $this->assertTrue((bool) $user->fresh()->mfa->is_enabled);

        $this->postJson('/api/security/mfa/disable', ['code' => $this->currentOtp($secret)])->assertOk();
        $this->assertFalse((bool) $user->fresh()->mfa?->is_enabled);
    }

    public function test_password_change_rejects_invalid_input(): void
    {
        $user = $this->makeUser();
        Passport::actingAs($user, [], 'api', $this->firstPartyClient());

        $this->postJson('/api/security/password', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['current_password', 'password', 'code']);

        $this->postJson('/api/security/password', [
            'current_password' => 'not-my-password',
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
            'code' => '123456',
        ])->assertJsonValidationErrors('current_password');

        $this->assertTrue(Hash::check(self::PASSWORD, $user->fresh()->password));
    }

    public function test_password_change_with_a_valid_mfa_code(): void
    {
        $user = $this->makeUser();
        $secret = $this->enrolMfa($user);
        Passport::actingAs($user, [], 'api', $this->firstPartyClient());

        $this->postJson('/api/security/password', [
            'current_password' => self::PASSWORD,
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
            'code' => $this->currentOtp($secret),
        ])->assertOk();

        $this->assertTrue(Hash::check(self::NEW_PASSWORD, $user->fresh()->password));
    }

    public function test_connected_apps_lists_and_revokes_only_own_tokens(): void
    {
        Bus::fake();
        $user = $this->makeUser();
        $own = $this->issueAccessToken($user);
        $foreign = $this->issueAccessToken($this->makeUser());
        Passport::actingAs($user, [], 'api', $this->firstPartyClient());

        $this->getJson('/api/connected-apps')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $own);

        $this->deleteJson("/api/connected-apps/{$foreign}")->assertNotFound();
        $this->assertFalse((bool) DB::table('oauth_access_tokens')->where('id', $foreign)->value('revoked'));

        $this->deleteJson("/api/connected-apps/{$own}")->assertOk();
        $this->assertTrue((bool) DB::table('oauth_access_tokens')->where('id', $own)->value('revoked'));
    }

    public function test_userinfo_requires_the_openid_scope(): void
    {
        $user = $this->makeUser();

        Passport::actingAs($user, ['profile'], 'api', $this->thirdPartyClient());
        $this->getJson('/api/userinfo')->assertForbidden();
    }

    public function test_userinfo_releases_only_consented_claims(): void
    {
        $user = $this->makeUser();
        Passport::actingAs($user, ['openid'], 'api', $this->thirdPartyClient());

        $this->getJson('/api/userinfo')
            ->assertOk()
            ->assertJsonPath('data.sub', $user->uuid)
            ->assertJsonMissingPath('data.email');
    }
}
