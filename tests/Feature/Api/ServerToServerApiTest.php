<?php

namespace Tests\Feature\Api;

use App\Enums\UserRole;
use App\Models\ExternalSyncClient;
use App\Models\Group;
use App\Models\Stage;
use App\Models\User;
use App\Notifications\ResetPasswordNotification;
use Illuminate\Support\Facades\Notification;
use Laravel\Passport\Client;
use Tests\MysqlFeatureTestCase;

/**
 * Endpoints called by registered OAuth clients with their client_id/secret:
 * /api/password/forgot and /api/external/users/sync.
 */
class ServerToServerApiTest extends MysqlFeatureTestCase
{
    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        $this->client = $this->thirdPartyClient('Partner');
    }

    private function credentials(array $overrides = []): array
    {
        return [
            'client_id' => $this->client->getKey(),
            'client_secret' => $this->client->plainSecret,
            ...$overrides,
        ];
    }

    public function test_forgot_password_rejects_invalid_input(): void
    {
        $this->postJson('/api/password/forgot', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['client_id', 'client_secret', 'email', 'membership_code']);

        $this->postJson('/api/password/forgot', $this->credentials(['email' => 'not-an-email']))
            ->assertJsonValidationErrors('email');
    }

    public function test_forgot_password_rejects_bad_client_credentials(): void
    {
        $user = $this->makeUser();

        // OAuthClientException defaults to 400 (the OpenAPI docs say 401).
        $this->postJson('/api/password/forgot', $this->credentials(['client_secret' => 'wrong', 'email' => $user->email]))
            ->assertBadRequest()
            ->assertJsonPath('message', __('messages.invalid_client_credentials'));

        Notification::assertNothingSent();
    }

    public function test_forgot_password_emails_the_user_by_membership_code(): void
    {
        $user = $this->makeUser();

        $this->postJson('/api/password/forgot', $this->credentials(['membership_code' => $user->membership_code]))
            ->assertOk();

        Notification::assertSentTo($user, ResetPasswordNotification::class);
    }

    public function test_forgot_password_answers_the_same_for_unknown_users(): void
    {
        $this->postJson('/api/password/forgot', $this->credentials(['email' => 'nobody@example.com']))
            ->assertOk();

        Notification::assertNothingSent();
    }

    public function test_sync_rejects_invalid_input(): void
    {
        $this->postJson('/api/external/users/sync', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['client_id', 'client_secret', 'membership_code']);

        $this->postJson('/api/external/users/sync', $this->credentials([
            'membership_code' => 'EXT-1',
            'email' => 'nope',
            'date_of_birth' => now()->addDay()->toDateString(),
            'groups' => ['a', 'a'],
        ]))->assertJsonValidationErrors(['email', 'date_of_birth', 'groups.0']);
    }

    public function test_sync_rejects_bad_credentials_and_clients_not_allowlisted(): void
    {
        $payload = ['membership_code' => 'EXT-1', 'name' => 'External'];

        $this->postJson('/api/external/users/sync', $this->credentials(['client_secret' => 'wrong', ...$payload]))
            ->assertBadRequest();

        $this->postJson('/api/external/users/sync', $this->credentials($payload))
            ->assertForbidden();

        $this->assertDatabaseMissing('users', ['membership_code' => 'EXT-1']);
    }

    public function test_allowlisted_client_creates_then_updates_a_user(): void
    {
        ExternalSyncClient::setAllowed($this->client->getKey(), true);
        Stage::factory()->create();

        $this->postJson('/api/external/users/sync', $this->credentials([
            'membership_code' => 'EXT-1',
            'name' => 'External Person',
            'stage' => 'youth',
            'groups' => ['Choir'],
        ]))
            ->assertCreated()
            ->assertJsonPath('created', true)
            ->assertJsonPath('user.stage.code', 'youth')
            ->assertJsonPath('user.groups', ['Choir']);

        $this->postJson('/api/external/users/sync', $this->credentials([
            'membership_code' => 'EXT-1',
            'name' => 'Renamed Person',
        ]))
            ->assertOk()
            ->assertJsonPath('created', false);

        $this->assertSame('Renamed Person', User::where('membership_code', 'EXT-1')->value('name'));
    }

    public function test_sync_treats_new_group_names_differing_only_in_case_as_one_group(): void
    {
        ExternalSyncClient::setAllowed($this->client->getKey(), true);

        // 'distinct' is case-sensitive, so both names pass validation and reach the service.
        $this->postJson('/api/external/users/sync', $this->credentials([
            'membership_code' => 'EXT-1',
            'name' => 'External Person',
            'groups' => ['Choir', 'choir'],
        ]))
            ->assertCreated()
            ->assertJsonPath('user.groups', ['Choir']);

        $this->assertSame(1, Group::whereRaw('LOWER(name) = ?', ['choir'])->count());
        $this->assertSame(1, User::where('membership_code', 'EXT-1')->sole()->groups()->count());
    }

    public function test_sync_cannot_modify_an_admin_account(): void
    {
        ExternalSyncClient::setAllowed($this->client->getKey(), true);
        $admin = $this->makeUser(UserRole::Admin);

        $this->postJson('/api/external/users/sync', $this->credentials([
            'membership_code' => $admin->membership_code,
            'name' => 'Hijacked',
        ]))->assertForbidden();

        $this->assertNotSame('Hijacked', $admin->fresh()->name);
    }
}
