<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ExternalSyncClient;
use App\Models\Stage;
use App\Models\User;
use App\Notifications\VerifyEmailNotification;
use App\Services\EmailVerificationService;
use App\Services\UserService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Laravel\Passport\ClientRepository;
use Tests\TestCase;

/**
 * email_verified must only become true after the member proves they control
 * the address (client apps link accounts by verified email).
 */
class EmailVerificationTest extends TestCase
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

    private function makeUser(UserRole $role = UserRole::User, array $attributes = []): User
    {
        $stage = Stage::firstOrCreate(['code' => 'adult'], ['name' => 'Adult']);
        $user = User::factory()->create(['stage_id' => $stage->id, 'role' => $role, 'email_verified_at' => null, ...$attributes]);

        if ($role !== UserRole::User) {
            $user->assignRole($role->value);
        }

        return $user->fresh();
    }

    private function linkFor(User $user, ?string $email = null): string
    {
        return URL::temporarySignedRoute('email.verify', now()->addHour(), [
            'user' => $user->uuid,
            'hash' => EmailVerificationService::hashFor($email ?? $user->email),
        ]);
    }

    public function test_signed_link_verifies_the_email(): void
    {
        $user = $this->makeUser();

        $this->get($this->linkFor($user))->assertRedirect(route('welcome'));

        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_unsigned_or_tampered_links_are_rejected(): void
    {
        $user = $this->makeUser();
        $hash = EmailVerificationService::hashFor($user->email);

        $this->get("/email/verify/{$user->uuid}/{$hash}")->assertForbidden();
        $this->get(str_replace($user->uuid, $this->makeUser()->uuid, $this->linkFor($user)))->assertForbidden();

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_link_for_a_previous_address_does_not_verify_the_new_one(): void
    {
        $user = $this->makeUser(attributes: ['email' => 'old@example.test']);
        $oldLink = $this->linkFor($user);
        $user->forceFill(['email' => 'new@example.test'])->save();

        $this->get($oldLink)->assertRedirect(route('welcome'));

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_expired_link_is_rejected(): void
    {
        $user = $this->makeUser();
        $link = URL::temporarySignedRoute('email.verify', now()->subMinute(), [
            'user' => $user->uuid,
            'hash' => EmailVerificationService::hashFor($user->email),
        ]);

        $this->get($link)->assertForbidden();
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_admin_email_change_sends_a_verification_link(): void
    {
        Notification::fake();
        $user = $this->makeUser(attributes: ['email_verified_at' => now()]);
        $this->actingAs($this->makeUser(UserRole::SuperAdmin));

        app(UserService::class)->updateDetails($user, [
            'name' => $user->name,
            'email' => 'changed@example.test',
            'stage_id' => $user->stage_id,
            'role' => UserRole::User->value,
        ]);

        $this->assertNull($user->fresh()->email_verified_at);
        Notification::assertSentTo($user, VerifyEmailNotification::class);
    }

    public function test_sync_created_user_gets_a_verification_link(): void
    {
        Notification::fake();
        Stage::firstOrCreate(['code' => 'adult'], ['name' => 'Adult']);
        $relay = app(ClientRepository::class)->createAuthorizationCodeGrantClient('Relay', ['https://relay.example/callback']);
        ExternalSyncClient::setAllowed((string) $relay->getKey(), true);

        $this->postJson('/api/external/users/sync', [
            'client_id' => $relay->getKey(),
            'client_secret' => $relay->plainSecret,
            'membership_code' => 'SYNC-1',
            'name' => 'Synced Member',
            'email' => 'synced@example.test',
        ])->assertSuccessful();

        $user = User::where('membership_code', 'SYNC-1')->firstOrFail();
        $this->assertNull($user->email_verified_at);
        Notification::assertSentTo($user, VerifyEmailNotification::class);
    }

    public function test_admin_can_resend_but_not_for_an_account_they_cannot_manage(): void
    {
        Notification::fake();
        $member = $this->makeUser();
        $superAdmin = $this->makeUser(UserRole::SuperAdmin);

        $this->actingAs($this->makeUser(UserRole::Secretary));

        $this->post(route('admin.users.verification-email', $member))->assertRedirect();
        Notification::assertSentTo($member, VerifyEmailNotification::class);

        $this->post(route('admin.users.verification-email', $superAdmin))->assertRedirect();
        Notification::assertNotSentTo($superAdmin, VerifyEmailNotification::class);
    }
}
