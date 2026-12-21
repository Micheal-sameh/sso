<?php

namespace Tests\Feature;

use App\Enums\ClientAccessMode;
use App\Enums\UserClaim;
use App\Exceptions\Auth\InvalidMfaCodeException;
use App\Jobs\NotifyClientUserUpdatedJob;
use App\Models\ClientMeta;
use App\Models\ExternalSyncClient;
use App\Models\Stage;
use App\Models\Token;
use App\Models\User;
use App\Models\UserMfa;
use App\Services\MfaService;
use App\Services\OAuthClientService;
use App\Services\UserService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use PragmaRX\Google2FA\Google2FA;
use Spatie\MediaLibrary\MediaCollections\Exceptions\FileNameNotAllowed;
use Tests\TestCase;

/**
 * Regression tests for four leads from the full security audit (run-1):
 * sync email takeover, unthrottled API MFA/password checks, .html uploads on
 * the public disk, and userinfo releasing claims beyond the consented scopes.
 */
class AuditFixesTest extends TestCase
{
    use RefreshDatabase;

    /** See SecurityHardeningTest: the migrations need a throwaway MySQL database. */
    protected function setUp(): void
    {
        if (getenv('DB_CONNECTION') !== 'mysql') {
            $this->markTestSkipped('Requires a throwaway MySQL database (set DB_CONNECTION=mysql, DB_DATABASE=<test db>).');
        }

        parent::setUp();

        // UserDTO checks the "manage admin access" permission, which must exist.
        $this->seed(RolesAndPermissionsSeeder::class);
        config(['mfa.required' => false]);
    }

    protected function tearDown(): void
    {
        if ($this->app !== null) {
            Cache::flush();
        }

        parent::tearDown();
    }

    private function makeUser(array $attributes = []): User
    {
        $stage = Stage::first() ?? Stage::create(['name' => 'Adult', 'code' => 'adult']);

        return User::factory()->create(['stage_id' => $stage->id, ...$attributes])->fresh();
    }

    /** @param  list<string>|null  $sharedClaims  the fields the app is configured to receive; null = the defaults */
    private function thirdPartyClient(bool $internal = false, ?string $logoutUri = null, ?array $sharedClaims = null): Client
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('App '.Str::random(4), ['https://app.example/callback']);

        ClientMeta::create([
            'oauth_client_id' => $client->getKey(),
            'app_name' => $client->name,
            'access_mode' => ClientAccessMode::All,
            'logout_uri' => $logoutUri,
            'logout_secret' => $logoutUri ? Str::random(40) : null,
            'is_internal' => $internal,
            'shared_claims' => $sharedClaims,
        ]);

        return $client;
    }

    // --- Lead: external sync could replace a user's email and hijack resets ---

    private function syncClient(): Client
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('Relay', ['https://relay.example/callback']);
        ExternalSyncClient::setAllowed((string) $client->getKey(), true);

        return $client;
    }

    private function sync(Client $client, array $data)
    {
        return $this->postJson('/api/external/users/sync', [
            'client_id' => $client->getKey(),
            'client_secret' => $client->plainSecret,
            ...$data,
        ]);
    }

    public function test_sync_cannot_replace_an_existing_users_email(): void
    {
        $user = $this->makeUser(['email' => 'member@example.test']);

        $this->sync($this->syncClient(), ['membership_code' => $user->membership_code, 'email' => 'attacker@example.test'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');

        $this->assertSame('member@example.test', $user->fresh()->email);
    }

    public function test_sync_may_resend_the_same_email_or_fill_a_missing_one(): void
    {
        $client = $this->syncClient();
        $same = $this->makeUser(['email' => 'same@example.test']);
        $empty = $this->makeUser(['email' => null]);

        $this->sync($client, ['membership_code' => $same->membership_code, 'email' => 'SAME@example.test', 'phone' => '0100'])
            ->assertSuccessful();
        $this->assertSame('0100', $same->fresh()->phone);

        $this->sync($client, ['membership_code' => $empty->membership_code, 'email' => 'new@example.test'])
            ->assertSuccessful();
        $this->assertSame('new@example.test', $empty->fresh()->email);
    }

    // --- Lead: unthrottled TOTP / password checks on the first-party API ---

    private function actAsMobile(User $user): void
    {
        Passport::actingAs($user, [], 'api', app(ClientRepository::class)->createPersonalAccessGrantClient('Mobile', 'users'));
    }

    private function enrolMfa(User $user): string
    {
        $secret = app(MfaService::class)->generateSecret();
        UserMfa::create(['user_id' => $user->id, 'secret' => $secret, 'is_enabled' => true, 'recovery_codes' => []]);

        return $secret;
    }

    public function test_api_mfa_disable_is_rate_limited(): void
    {
        $user = $this->makeUser();
        $this->enrolMfa($user);
        $this->actAsMobile($user);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/security/mfa/disable', ['code' => '000000'])->assertStatus(422);
        }

        $this->postJson('/api/security/mfa/disable', ['code' => '000000'])->assertStatus(429);
        $this->assertTrue((bool) $user->mfa()->first()->is_enabled);
    }

    public function test_api_password_change_is_rate_limited(): void
    {
        $user = $this->makeUser();
        $this->actAsMobile($user);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/security/password', [
                'current_password' => 'wrong-password-'.$i,
                'password' => 'NewPassword!234',
                'password_confirmation' => 'NewPassword!234',
            ])->assertStatus(422);
        }

        $this->postJson('/api/security/password', [
            'current_password' => 'wrong-password',
            'password' => 'NewPassword!234',
            'password_confirmation' => 'NewPassword!234',
        ])->assertStatus(429);
    }

    public function test_a_totp_code_cannot_be_replayed_to_disable_mfa(): void
    {
        $user = $this->makeUser();
        $secret = $this->enrolMfa($user);
        $code = app(Google2FA::class)->getCurrentOtp($secret);

        // The code was already used (e.g. to log in) inside its window.
        $this->assertTrue(app(MfaService::class)->verify($user, $code));

        $this->expectException(InvalidMfaCodeException::class);
        app(MfaService::class)->disableMfa($user->fresh(), $code);
    }

    // --- Lead: uploads kept a client-chosen .html extension on the public disk ---

    /** @var list<UploadedFile> */
    private array $fakePngs = [];

    /** A real PNG whose client file name claims to be HTML. */
    private function pngNamed(string $name): UploadedFile
    {
        // Keep the fake on the test: its temp file is deleted when it is garbage
        // collected, which would otherwise happen before the upload is read.
        $this->fakePngs[] = $png = UploadedFile::fake()->image('real.png', 10, 10);

        return new UploadedFile($png->getPathname(), $name, 'image/png', null, true);
    }

    public function test_avatar_is_stored_under_a_server_chosen_image_name(): void
    {
        Storage::fake('public');
        $user = $this->makeUser();

        app(UserService::class)->updateAvatar($user, $this->pngNamed('poc.html'));

        $media = $user->fresh()->getFirstMedia('avatar');
        $this->assertNotNull($media);
        $this->assertStringEndsWith('.png', $media->file_name);
        $this->assertStringNotContainsString('html', $media->file_name);
    }

    public function test_avatar_upload_link_renames_an_html_named_image(): void
    {
        Storage::fake('public');
        $user = $this->makeUser();
        $url = app(UserService::class)->generateAvatarUploadLink($user);

        $this->post(parse_url($url, PHP_URL_PATH), ['avatar' => $this->pngNamed('poc.html')])
            ->assertSessionHasNoErrors();

        $this->assertStringEndsWith('.png', $user->fresh()->getFirstMedia('avatar')->file_name);
    }

    public function test_media_library_rejects_non_image_extensions_as_a_backstop(): void
    {
        Storage::fake('public');
        $user = $this->makeUser();

        $this->expectException(FileNameNotAllowed::class);
        $user->addMedia($this->pngNamed('poc.html'))->toMediaCollection('avatar');
    }

    // --- Lead: /api/userinfo ignored the scopes the user consented to ---

    private function fullProfileUser(): User
    {
        return $this->makeUser(['phone' => '01001234567', 'date_of_birth' => '1990-01-02', 'email' => 'm@example.test']);
    }

    public function test_userinfo_with_only_openid_returns_only_the_subject(): void
    {
        $user = $this->fullProfileUser();
        Passport::actingAs($user, ['openid'], 'api', $this->thirdPartyClient());

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        $this->assertSame(['sub', 'aud'], array_keys($data));
        $this->assertSame($user->uuid, $data['sub']);
    }

    public function test_userinfo_releases_only_the_claims_of_granted_scopes(): void
    {
        $user = $this->fullProfileUser();
        // The app is set to receive every field; only the consented scope decides what it gets.
        $client = $this->thirdPartyClient(sharedClaims: UserClaim::values());
        Passport::actingAs($user, ['openid', 'email'], 'api', $client);

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        $this->assertEqualsCanonicalizing(['sub', 'aud', 'email'], array_keys($data));
        foreach (['phone_number', 'birthdate', 'membership_code', 'groups', 'stage', 'is_admin', 'mfa_enabled', 'role'] as $claim) {
            $this->assertArrayNotHasKey($claim, $data);
        }
    }

    public function test_membership_scope_releases_only_the_membership_code(): void
    {
        $user = $this->fullProfileUser();
        Passport::actingAs($user, ['openid', 'membership'], 'api', $this->thirdPartyClient(sharedClaims: UserClaim::values()));

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        $this->assertEqualsCanonicalizing(['sub', 'aud', 'membership_code'], array_keys($data));
        $this->assertSame($user->membership_code, $data['membership_code']);
    }

    public function test_internal_clients_skip_consent_and_get_their_default_fields(): void
    {
        $user = $this->fullProfileUser();
        Passport::actingAs($user, ['openid'], 'api', $this->thirdPartyClient(internal: true));

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        // No consent screen, so no scope is needed; an internal app that was never
        // configured gets name, phone number and membership code (see UserClaim::defaults()).
        $this->assertEqualsCanonicalizing(['sub', 'aud', 'name', 'phone_number', 'membership_code'], array_keys($data));
        $this->assertSame('01001234567', $data['phone_number']);
    }

    public function test_user_updated_webhook_is_limited_to_the_granted_scopes(): void
    {
        Queue::fake();
        $user = $this->fullProfileUser();
        $external = $this->thirdPartyClient(logoutUri: 'https://app.example/logout');
        $internal = $this->thirdPartyClient(internal: true, logoutUri: 'https://internal.example/logout');

        foreach ([[$external, ['openid', 'profile']], [$internal, ['openid']]] as [$client, $scopes]) {
            Token::forceCreate([
                'id' => Str::random(80),
                'user_id' => $user->id,
                'client_id' => $client->getKey(),
                'name' => null,
                'scopes' => $scopes,
                'revoked' => false,
                'expires_at' => now()->addHour(),
            ]);
        }

        app(OAuthClientService::class)->notifyClientsUserUpdated($user);

        $payloads = [];
        Queue::assertPushed(NotifyClientUserUpdatedJob::class, function (NotifyClientUserUpdatedJob $job) use (&$payloads) {
            $read = fn (string $p) => (new \ReflectionProperty($job, $p))->getValue($job);
            $payloads[$read('clientId')] = $read('userInfo');

            return true;
        });

        // An external app that was never configured is sent just the name, whatever scopes it holds.
        $this->assertEqualsCanonicalizing(['sub', 'name'], array_keys($payloads[(string) $external->getKey()]));
        $this->assertSame('01001234567', $payloads[(string) $internal->getKey()]['phone_number']);
    }
}
