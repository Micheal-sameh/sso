<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Exceptions\Auth\TooManyLoginAttemptsException;
use App\Http\Middleware\EnsureMfaEnabled;
use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Models\Stage;
use App\Models\User;
use App\Services\LoginAttemptLimiter;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\SoftwareAuthenticator;
use Tests\TestCase;

/**
 * The real WebAuthn ceremony, end to end, against a software authenticator
 * (see SoftwareAuthenticator): a passkey is registered on the accounts host and
 * used to sign in on the auth host, with real signature checking, origin and
 * relying-party validation, and user verification.
 */
class PasskeyCeremonyTest extends TestCase
{
    use RefreshDatabase;

    private const AUTH = 'auth.example.test';

    private const ACCOUNTS = 'accounts.example.test';

    private const CONSENT = 'https://auth.example.test/oauth/authorize?client_id=1';

    protected function setUp(): void
    {
        if (getenv('DB_CONNECTION') !== 'mysql') {
            $this->markTestSkipped('Requires a throwaway MySQL database.');
        }

        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
        $this->withoutVite();
        config([
            'app.auth_host' => self::AUTH,
            'app.accounts_host' => self::ACCOUNTS,
            'passkeys.relying_party_id' => 'example.test',
            'passkeys.allowed_origins' => ['https://'.self::AUTH, 'https://'.self::ACCOUNTS],
            'mfa.required' => true,
            'inertia.pages.paths' => [resource_path('ts/pages')],
        ]);
    }

    private function makeUser(UserRole $role = UserRole::User, array $attributes = []): User
    {
        $stage = Stage::first() ?? Stage::create(['name' => 'Adult', 'code' => 'adult']);
        $user = User::factory()->create(['stage_id' => $stage->id, 'role' => $role] + $attributes);

        if ($role !== UserRole::User) {
            $user->assignRole($role->value);
        }

        return $user->fresh();
    }

    /** Registers the authenticator's passkey for the user on the accounts host; returns the WebAuthn user handle. */
    private function register(User $user, SoftwareAuthenticator $phone, string $name = 'Test phone'): string
    {
        $this->actingAs($user)->withSession([EnsureSessionIsCurrent::SIGNED_IN_AT => microtime(true)]);

        $options = $this->getJson('https://'.self::ACCOUNTS.'/user/passkeys/options')->assertOk()->json('options');

        $this->postJson('https://'.self::ACCOUNTS.'/user/passkeys', [
            'name' => $name,
            'credential' => $phone->register($options, 'https://'.self::ACCOUNTS),
        ])->assertOk();

        return $options['user']['id'];
    }

    /** Back to a signed-out browser that was sent to the auth host by an app. */
    private function signOutAndComeFromAnApp(): void
    {
        $this->post('https://'.self::ACCOUNTS.'/logout');
        $this->withSession(['url.intended' => self::CONSENT]);
    }

    private function loginOptions(): array
    {
        return $this->getJson('https://'.self::AUTH.'/passkeys/login/options')->assertOk()->json('options');
    }

    private function signIn(array $credential)
    {
        return $this->postJson('https://'.self::AUTH.'/passkeys/login', ['credential' => $credential, 'remember' => false]);
    }

    // ---- registration ---------------------------------------------------------------------

    public function test_a_passkey_can_be_registered_on_the_accounts_host(): void
    {
        $user = $this->makeUser();

        $this->register($user, new SoftwareAuthenticator, 'My iPhone');

        $this->assertDatabaseHas('passkeys', ['user_id' => $user->id, 'name' => 'My iPhone']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'passkey_registered', 'user_id' => $user->id]);
    }

    public function test_registration_from_an_unknown_origin_is_refused(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;

        $this->actingAs($user)->withSession([EnsureSessionIsCurrent::SIGNED_IN_AT => microtime(true)]);
        $options = $this->getJson('https://'.self::ACCOUNTS.'/user/passkeys/options')->json('options');

        $this->postJson('https://'.self::ACCOUNTS.'/user/passkeys', [
            'name' => 'Phishing site',
            'credential' => $phone->register($options, 'https://evil.example'),
        ])->assertClientError();

        $this->assertDatabaseCount('passkeys', 0);
    }

    public function test_registration_for_another_relying_party_is_refused(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;

        $this->actingAs($user)->withSession([EnsureSessionIsCurrent::SIGNED_IN_AT => microtime(true)]);
        $options = $this->getJson('https://'.self::ACCOUNTS.'/user/passkeys/options')->json('options');

        $this->postJson('https://'.self::ACCOUNTS.'/user/passkeys', [
            'name' => 'Wrong RP',
            'credential' => $phone->register($options, 'https://'.self::ACCOUNTS, rpId: 'other.example'),
        ])->assertClientError();

        $this->assertDatabaseCount('passkeys', 0);
    }

    public function test_a_passkey_without_user_verification_is_not_accepted(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;

        $this->actingAs($user)->withSession([EnsureSessionIsCurrent::SIGNED_IN_AT => microtime(true)]);
        $options = $this->getJson('https://'.self::ACCOUNTS.'/user/passkeys/options')->json('options');

        $this->postJson('https://'.self::ACCOUNTS.'/user/passkeys', [
            'name' => 'No biometric',
            'credential' => $phone->register($options, 'https://'.self::ACCOUNTS, flags: SoftwareAuthenticator::FLAG_USER_PRESENT),
        ])->assertClientError();

        $this->assertDatabaseCount('passkeys', 0);
    }

    // ---- signing in -----------------------------------------------------------------------

    public function test_a_passkey_registered_on_accounts_signs_in_on_the_auth_host_and_returns_to_the_app(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);

        $this->signOutAndComeFromAnApp();
        $options = $this->loginOptions();

        $this->signIn($phone->sign($options, 'https://'.self::AUTH, $handle))
            ->assertOk()
            ->assertJson(['redirect' => self::CONSENT]);

        $this->assertAuthenticatedAs($user);
        $this->assertNotNull($user->passkeys()->first()->last_used_at);
        $this->assertDatabaseHas('audit_logs', ['action' => 'passkey_signed_in', 'user_id' => $user->id]);
    }

    public function test_a_passkey_sign_in_needs_no_authenticator_app_code(): void
    {
        $admin = $this->makeUser(UserRole::Admin);
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($admin, $phone);

        $this->signOutAndComeFromAnApp();
        $this->signIn($phone->sign($this->loginOptions(), 'https://'.self::AUTH, $handle))->assertOk();

        // MFA is required app-wide and this admin has no authenticator app, yet is let through.
        $this->assertSame($admin->id, session(EnsureMfaEnabled::PASSKEY_SESSION_KEY));
        $this->get('https://'.self::ACCOUNTS.'/account/my-apps')->assertOk();
    }

    public function test_a_forged_signature_does_not_sign_anyone_in(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);

        $this->signOutAndComeFromAnApp();

        $this->signIn($phone->sign($this->loginOptions(), 'https://'.self::AUTH, $handle, tamper: true))->assertClientError();

        $this->assertGuest();
    }

    public function test_a_different_device_cannot_sign_in_as_the_user(): void
    {
        $user = $this->makeUser();
        $handle = $this->register($user, new SoftwareAuthenticator);

        $this->signOutAndComeFromAnApp();
        $stranger = new SoftwareAuthenticator;

        $this->signIn($stranger->sign($this->loginOptions(), 'https://'.self::AUTH, $handle))->assertClientError();

        $this->assertGuest();
    }

    public function test_signing_in_from_an_unknown_origin_is_refused(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);

        $this->signOutAndComeFromAnApp();

        $this->signIn($phone->sign($this->loginOptions(), 'https://evil.example', $handle))->assertClientError();

        $this->assertGuest();
    }

    public function test_signing_in_without_user_verification_is_refused(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);

        $this->signOutAndComeFromAnApp();

        $this->signIn($phone->sign($this->loginOptions(), 'https://'.self::AUTH, $handle, flags: SoftwareAuthenticator::FLAG_USER_PRESENT))
            ->assertClientError();

        $this->assertGuest();
    }

    public function test_a_challenge_cannot_be_replayed(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);

        $this->signOutAndComeFromAnApp();
        $assertion = $phone->sign($this->loginOptions(), 'https://'.self::AUTH, $handle);

        $this->signIn($assertion)->assertOk();
        $this->post('https://'.self::ACCOUNTS.'/logout');
        $this->withSession(['url.intended' => self::CONSENT]);

        // The same signed response again, without asking for a new challenge.
        $this->signIn($assertion)->assertClientError();
        $this->assertGuest();
    }

    public function test_a_deactivated_account_cannot_sign_in_with_a_valid_passkey(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);
        $user->forceFill(['is_active' => false])->save();

        $this->signOutAndComeFromAnApp();

        $this->signIn($phone->sign($this->loginOptions(), 'https://'.self::AUTH, $handle))->assertClientError();

        $this->assertGuest();
    }

    public function test_a_passkey_of_a_deleted_account_is_refused_not_a_server_error(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);
        $user->delete();

        $this->signOutAndComeFromAnApp();

        $this->signIn($phone->sign($this->loginOptions(), 'https://'.self::AUTH, $handle))->assertClientError();

        $this->assertGuest();
    }

    public function test_a_passkey_sign_in_clears_a_half_finished_password_login(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);

        $this->signOutAndComeFromAnApp();
        $this->withSession(['mfa_pending' => true, 'mfa_user_id' => 999, 'mfa_started_at' => now()->timestamp, 'mfa_attempts' => 2]);

        $this->signIn($phone->sign($this->loginOptions(), 'https://'.self::AUTH, $handle))->assertOk();

        $this->assertAuthenticatedAs($user);
        $this->assertNull(session('mfa_pending'));
        $this->assertNull(session('mfa_user_id'));
    }

    /**
     * Deliberate: the lockout throttles password guessing. A passkey can't be
     * guessed (it needs the enrolled device plus its biometric/PIN), so a lock
     * set by someone hammering the password form does not stop the real owner
     * signing in with theirs. Passkey sign-in also neither counts toward nor
     * clears the lockout; the password path stays locked.
     */
    public function test_a_passkey_signs_in_even_while_the_password_lockout_is_active(): void
    {
        $user = $this->makeUser();
        $phone = new SoftwareAuthenticator;
        $handle = $this->register($user, $phone);

        $limiter = app(LoginAttemptLimiter::class);
        for ($i = 0; $i < 4; $i++) {
            $limiter->recordFailure($user->membership_code);
        }

        try {
            $limiter->ensureNotLocked($user->membership_code);
            $this->fail('The account should be locked out for password logins.');
        } catch (TooManyLoginAttemptsException) {
            // Locked, as intended.
        }

        $this->signOutAndComeFromAnApp();
        $this->signIn($phone->sign($this->loginOptions(), 'https://'.self::AUTH, $handle))->assertOk();

        $this->assertAuthenticatedAs($user);

        $this->expectException(TooManyLoginAttemptsException::class);
        $limiter->ensureNotLocked($user->membership_code);
    }

    public function test_the_auth_host_hides_passkey_sign_in_unless_an_app_sent_the_user(): void
    {
        $this->getJson('https://'.self::AUTH.'/passkeys/login/options')
            ->assertRedirect('https://'.self::ACCOUNTS.'/passkeys/login/options');
    }
}
