<?php

namespace Tests\Feature;

use App\Models\Stage;
use App\Models\User;
use App\Models\UserMfa;
use App\Services\MfaService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use League\OAuth2\Server\ResourceServer;
use Mockery;
use PragmaRX\Google2FA\Google2FA;
use Psr\Http\Message\ServerRequestInterface;
use Tests\TestCase;

/**
 * Tokens must only be usable where their client is meant to use them:
 * third-party OAuth tokens can't manage the account, and Odoo's validation
 * endpoint only accepts tokens issued to Odoo's own client.
 */
class TokenAudienceTest extends TestCase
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
    }

    private function makeUser(): User
    {
        $stage = Stage::first() ?? Stage::create(['name' => 'Adult', 'code' => 'adult']);

        return User::factory()->create(['stage_id' => $stage->id]);
    }

    private function thirdPartyClient(): Client
    {
        return app(ClientRepository::class)->createAuthorizationCodeGrantClient('Third party', ['https://third.example/callback']);
    }

    private function firstPartyClient(): Client
    {
        return app(ClientRepository::class)->createPersonalAccessGrantClient('Mobile', 'users');
    }

    private function enrolMfa(User $user): string
    {
        $secret = app(MfaService::class)->generateSecret();
        UserMfa::create(['user_id' => $user->id, 'secret' => $secret, 'is_enabled' => true, 'recovery_codes' => []]);

        return $secret;
    }

    public function test_third_party_token_cannot_reach_account_management_endpoints(): void
    {
        $user = $this->makeUser();
        Passport::actingAs($user, ['openid', 'profile', 'email'], 'api', $this->thirdPartyClient());

        $this->getJson('/api/security')->assertForbidden();
        $this->getJson('/api/me')->assertForbidden();
        $this->getJson('/api/connected-apps')->assertForbidden();
        $this->postJson('/api/security/mfa/enable')->assertForbidden();
        $this->postJson('/api/auth/logout')->assertForbidden();
    }

    public function test_third_party_token_cannot_replace_the_users_mfa_secret(): void
    {
        $user = $this->makeUser();
        $original = $this->enrolMfa($user);
        Passport::actingAs($user, ['openid'], 'api', $this->thirdPartyClient());

        $attackerSecret = app(MfaService::class)->generateSecret();

        $this->postJson('/api/security/mfa/confirm', [
            'setup_token' => Crypt::encryptString($attackerSecret),
            'code' => (new Google2FA)->getCurrentOtp($attackerSecret),
        ])->assertForbidden();

        $this->assertSame($original, $user->mfa()->first()->secret);
    }

    public function test_first_party_token_can_reach_account_management_endpoints(): void
    {
        $user = $this->makeUser();
        Passport::actingAs($user, [], 'api', $this->firstPartyClient());

        $this->getJson('/api/security')->assertOk()->assertJsonPath('mfa_enabled', false);
    }

    public function test_token_without_a_known_client_is_rejected(): void
    {
        $user = $this->makeUser();
        Passport::actingAs($user, [], 'api');

        $this->getJson('/api/security')->assertForbidden();
    }

    public function test_enabled_mfa_cannot_be_re_enrolled_without_disabling_it_first(): void
    {
        $user = $this->makeUser();
        $original = $this->enrolMfa($user);
        Passport::actingAs($user, [], 'api', $this->firstPartyClient());

        $newSecret = app(MfaService::class)->generateSecret();

        $this->postJson('/api/security/mfa/confirm', [
            'setup_token' => Crypt::encryptString($newSecret),
            'code' => (new Google2FA)->getCurrentOtp($newSecret),
        ])->assertStatus(422)->assertJsonPath('message', __('messages.mfa_already_enabled'));

        $this->assertSame($original, $user->mfa()->first()->secret);
    }

    public function test_mfa_can_be_enrolled_when_not_yet_enabled(): void
    {
        $user = $this->makeUser();
        Passport::actingAs($user, [], 'api', $this->firstPartyClient());

        $secret = app(MfaService::class)->generateSecret();

        $this->postJson('/api/security/mfa/confirm', [
            'setup_token' => Crypt::encryptString($secret),
            'code' => (new Google2FA)->getCurrentOtp($secret),
        ])->assertOk()->assertJsonCount(MfaService::RECOVERY_CODE_COUNT, 'recovery_codes');

        $this->assertTrue((bool) $user->mfa()->first()->is_enabled);
    }

    /**
     * Stub the resource server so the validation endpoint sees a valid token
     * issued to $clientId for $user, without minting a signed JWT.
     */
    private function fakeValidToken(User $user, string $clientId): void
    {
        $server = Mockery::mock(ResourceServer::class);
        $server->shouldReceive('validateAuthenticatedRequest')->andReturnUsing(
            fn (ServerRequestInterface $request) => $request
                ->withAttribute('oauth_access_token_id', 'test-token')
                ->withAttribute('oauth_client_id', $clientId)
                ->withAttribute('oauth_user_id', (string) $user->id)
                ->withAttribute('oauth_scopes', ['openid', 'email']),
        );

        $this->app->instance(ResourceServer::class, $server);
    }

    public function test_odoo_validation_accepts_tokens_issued_to_odoo(): void
    {
        $user = $this->makeUser();
        $odoo = $this->thirdPartyClient();
        config(['services.odoo.client_id' => (string) $odoo->getKey()]);
        $this->fakeValidToken($user, (string) $odoo->getKey());

        $this->getJson('/api/oauth/odoo/validate?access_token=abc')
            ->assertOk()
            ->assertJsonPath('user_id', $user->uuid);
    }

    public function test_odoo_validation_rejects_tokens_issued_to_other_clients(): void
    {
        $user = $this->makeUser();
        $odoo = $this->thirdPartyClient();
        $other = $this->thirdPartyClient();
        config(['services.odoo.client_id' => (string) $odoo->getKey()]);
        $this->fakeValidToken($user, (string) $other->getKey());

        $this->getJson('/api/oauth/odoo/validate?access_token=abc')->assertUnauthorized();
    }

    public function test_odoo_validation_rejects_everything_when_not_configured(): void
    {
        $user = $this->makeUser();
        $odoo = $this->thirdPartyClient();
        config(['services.odoo.client_id' => null]);
        $this->fakeValidToken($user, (string) $odoo->getKey());

        $this->getJson('/api/oauth/odoo/validate?access_token=abc')->assertUnauthorized();
    }

    protected function tearDown(): void
    {
        if ($this->app !== null) {
            Cache::flush();
        }

        parent::tearDown();
    }
}
