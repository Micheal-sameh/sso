<?php

namespace Tests\Feature;

use App\Enums\ClientAccessMode;
use App\Enums\UserRole;
use App\Exceptions\Auth\SelfModificationException;
use App\Exceptions\Auth\UnauthorizedRoleChangeException;
use App\Jobs\NotifyClientLogoutJob;
use App\Jobs\NotifyClientUserUpdatedJob;
use App\Models\AuditLog;
use App\Models\ClientMeta;
use App\Models\ExternalSyncClient;
use App\Models\Group;
use App\Models\Stage;
use App\Models\Token;
use App\Models\User;
use App\Models\UserMfa;
use App\Repositories\Contracts\PasswordResetLinkTokenRepositoryContract;
use App\Services\MfaService;
use App\Services\UserService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

/**
 * Regression tests for the remaining leads and hardening notes of the full
 * security audit (run-1): lockout keying, account state at MFA completion,
 * client logout on deactivation, webhook ordering, admin-role consistency,
 * single-use links, auth-code revocation, audit redaction and the
 * default-credential check.
 */
class GapFixesTest extends TestCase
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
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    protected function tearDown(): void
    {
        if ($this->app !== null) {
            Cache::flush();
        }

        parent::tearDown();
    }

    private function stage(string $code = 'adult'): Stage
    {
        return Stage::firstOrCreate(['code' => $code], ['name' => ucfirst($code)]);
    }

    private function makeUser(UserRole $role = UserRole::User, array $attributes = []): User
    {
        $user = User::factory()->create(['stage_id' => $this->stage()->id, 'role' => $role, ...$attributes]);

        if ($role !== UserRole::User) {
            $user->assignRole($role->value);
        }

        return $user->fresh();
    }

    private function clientWithWebhook(ClientAccessMode $mode = ClientAccessMode::All): Client
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('App '.Str::random(4), ['https://app.example/callback']);

        ClientMeta::create([
            'oauth_client_id' => $client->getKey(),
            'app_name' => $client->name,
            'access_mode' => $mode,
            'logout_uri' => 'https://app.example/logout',
            'logout_secret' => Str::random(40),
            'is_internal' => false,
        ]);

        return $client;
    }

    private function tokenFor(User $user, Client $client, array $scopes = ['openid', 'profile']): Token
    {
        return Token::forceCreate([
            'id' => Str::random(80),
            'user_id' => $user->id,
            'client_id' => $client->getKey(),
            'name' => null,
            'scopes' => $scopes,
            'revoked' => false,
            'expires_at' => now()->addHour(),
        ]);
    }

    private function updatePayload(User $user, array $overrides = []): array
    {
        return [
            'name' => $user->name,
            'email' => $user->email,
            'stage_id' => $user->stage_id,
            'role' => $user->role->value,
            ...$overrides,
        ];
    }

    // --- Login lockout keyed on the stored code, not the submitted spelling ---

    public function test_accented_spelling_of_a_locked_code_is_still_locked(): void
    {
        $this->makeUser(attributes: ['membership_code' => 'AV-1', 'password' => 'correct-horse-battery']);

        for ($i = 0; $i < 4; $i++) {
            $this->postJson('/api/auth/login', ['membership_code' => 'AV-1', 'password' => 'wrong-guess'])->assertStatus(401);
        }

        // Under utf8mb4_unicode_ci "ÁV-1" finds the same account: same lock.
        $this->postJson('/api/auth/login', ['membership_code' => 'ÁV-1', 'password' => 'correct-horse-battery'])->assertStatus(429);
    }

    // --- Account state re-checked when the MFA step completes ---

    public function test_mfa_completion_after_deactivation_issues_no_token(): void
    {
        $this->artisan('passport:client', ['--personal' => true, '--name' => 'test', '--provider' => 'users']);
        $user = $this->makeUser(attributes: ['membership_code' => 'MF-1', 'password' => 'correct-horse-battery']);
        $secret = app(MfaService::class)->generateSecret();
        UserMfa::create(['user_id' => $user->id, 'secret' => $secret, 'is_enabled' => true, 'recovery_codes' => []]);

        $mfaToken = $this->postJson('/api/auth/login', ['membership_code' => 'MF-1', 'password' => 'correct-horse-battery'])
            ->assertOk()->json('data.mfa_token');
        $this->assertNotEmpty($mfaToken);

        $user->forceFill(['is_active' => false])->save();

        $this->postJson('/api/auth/mfa/verify', ['mfa_token' => $mfaToken, 'code' => app(Google2FA::class)->getCurrentOtp($secret)])
            ->assertStatus(401);
        $this->assertSame(0, Token::where('user_id', $user->id)->count());
    }

    // --- Deactivation signs the user out of client apps too ---

    public function test_admin_deactivation_sends_back_channel_logout(): void
    {
        Queue::fake();
        $user = $this->makeUser();
        $client = $this->clientWithWebhook();
        $this->tokenFor($user, $client);

        app(UserService::class)->toggleActive($user);

        Queue::assertPushed(NotifyClientLogoutJob::class, 1);
    }

    public function test_sync_deactivation_sends_back_channel_logout(): void
    {
        Queue::fake();
        $user = $this->makeUser();
        $this->tokenFor($user, $this->clientWithWebhook());
        $relay = app(ClientRepository::class)->createAuthorizationCodeGrantClient('Relay', ['https://relay.example/callback']);
        ExternalSyncClient::setAllowed((string) $relay->getKey(), true);

        $this->postJson('/api/external/users/sync', [
            'client_id' => $relay->getKey(),
            'client_secret' => $relay->plainSecret,
            'membership_code' => $user->membership_code,
            'is_active' => false,
        ])->assertSuccessful();

        Queue::assertPushed(NotifyClientLogoutJob::class, 1);
        $this->assertSame(0, Token::where('user_id', $user->id)->where('revoked', false)->count());
    }

    public function test_revoking_credentials_also_revokes_unredeemed_auth_codes(): void
    {
        $user = $this->makeUser();
        $client = $this->clientWithWebhook();
        DB::table('oauth_auth_codes')->insert([
            'id' => Str::random(80), 'user_id' => $user->id, 'client_id' => $client->getKey(),
            'scopes' => '[]', 'revoked' => false, 'expires_at' => now()->addMinutes(10),
        ]);

        app(UserService::class)->toggleActive($user);

        $this->assertSame(0, DB::table('oauth_auth_codes')->where('user_id', $user->id)->where('revoked', false)->count());
    }

    // --- user.updated: no push to apps the edit just de-authorized; stable change time ---

    public function test_profile_is_not_pushed_to_an_app_the_edit_just_excluded(): void
    {
        Queue::fake();
        $youth = $this->stage('youth');
        $adult = $this->stage('adult');
        $user = $this->makeUser(attributes: ['stage_id' => $youth->id]);
        $client = $this->clientWithWebhook(ClientAccessMode::Stage);
        ClientMeta::where('oauth_client_id', $client->getKey())->firstOrFail()->stages()->attach($youth->id);
        $this->tokenFor($user, $client);

        $this->actingAs($this->makeUser(UserRole::SuperAdmin));
        app(UserService::class)->updateDetails($user, $this->updatePayload($user, ['stage_id' => $adult->id]));

        Queue::assertPushed(NotifyClientLogoutJob::class, 1);
        Queue::assertNotPushed(NotifyClientUserUpdatedJob::class);
    }

    public function test_user_updated_change_time_is_fixed_at_dispatch(): void
    {
        $read = fn (NotifyClientUserUpdatedJob $job) => (new \ReflectionProperty($job, 'changedAt'))->getValue($job);

        $job = new NotifyClientUserUpdatedJob('client', ['sub' => 'x'], 'https://app.example/logout', 'secret');
        $first = $read($job);
        usleep(2000);

        // Survives queue serialization unchanged (as a retry would see it).
        $this->assertNotNull($first);
        $this->assertSame($first, $read(unserialize(serialize($job))));
        $this->assertSame('fixed', $read(new NotifyClientUserUpdatedJob('c', [], 'u', 's', 'fixed')));
    }

    // --- Admin authority: spatie roles count, unchanged edits keep them ---

    public function test_secretary_cannot_manage_an_account_granted_admin_via_toggle(): void
    {
        $granted = $this->makeUser();
        $granted->assignRole(UserRole::Admin->value);

        $this->actingAs($this->makeUser(UserRole::Secretary));

        $this->expectException(UnauthorizedRoleChangeException::class);
        app(UserService::class)->assertCanManage($granted->fresh());
    }

    public function test_unchanged_role_edit_keeps_a_toggled_admin_role(): void
    {
        $granted = $this->makeUser();
        $granted->assignRole(UserRole::Admin->value);
        $this->actingAs($this->makeUser(UserRole::SuperAdmin));

        app(UserService::class)->updateDetails($granted, $this->updatePayload($granted, ['name' => 'Renamed']));

        $this->assertTrue($granted->fresh()->hasRole(UserRole::Admin->value));
    }

    public function test_admin_cannot_change_their_own_stage(): void
    {
        $admin = $this->makeUser(UserRole::Admin);
        $this->actingAs($admin);

        $this->expectException(SelfModificationException::class);
        app(UserService::class)->updateDetails($admin, $this->updatePayload($admin, ['stage_id' => $this->stage('youth')->id]));
    }

    public function test_changing_email_clears_verification(): void
    {
        $user = $this->makeUser(attributes: ['email_verified_at' => now()]);
        $this->actingAs($this->makeUser(UserRole::SuperAdmin));

        app(UserService::class)->updateDetails($user, $this->updatePayload($user, ['email' => 'changed@example.test']));

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_secretary_cannot_delete_a_group_containing_an_admin(): void
    {
        $group = Group::create(['name' => 'Choir']);
        $group->users()->attach($this->makeUser(UserRole::SuperAdmin)->id);

        $this->actingAs($this->makeUser(UserRole::Secretary))
            ->delete(route('admin.groups.destroy', $group))
            ->assertRedirect();

        $this->assertNotNull(Group::find($group->id));
    }

    // --- Single-use links, audit redaction, default credential check ---

    public function test_reset_link_can_be_claimed_only_once(): void
    {
        $user = $this->makeUser();
        $repo = app(PasswordResetLinkTokenRepositoryContract::class);
        $record = $repo->findValid($repo->create($user)->token);
        $this->assertNotNull($record);

        $this->assertTrue($repo->markUsed($record));
        $this->assertFalse($repo->markUsed($record));
    }

    public function test_audit_log_does_not_store_password_hashes(): void
    {
        $user = $this->makeUser();
        $user->forceFill(['password' => 'another-long-password'])->save();

        $log = AuditLog::where('model_id', $user->id)->where('action', 'updated')->latest('id')->firstOrFail();

        $this->assertSame('[redacted]', $log->new_values['password']);
        $this->assertStringNotContainsString('$2y$', json_encode([$log->old_values, $log->new_values]));
    }

    public function test_default_credential_check_finds_and_rotates_known_passwords(): void
    {
        $exposed = $this->makeUser(UserRole::SuperAdmin, ['membership_code' => 'e1c1f1nr1', 'password' => 'Misho$1234']);

        $this->artisan('security:check-default-credentials')->assertFailed();
        $this->artisan('security:check-default-credentials', ['--rotate' => true])->assertSuccessful();

        $this->assertFalse(Hash::check('Misho$1234', $exposed->fresh()->password));
        $this->artisan('security:check-default-credentials')->assertSuccessful();
    }
}
