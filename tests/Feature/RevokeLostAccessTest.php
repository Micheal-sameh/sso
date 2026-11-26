<?php

namespace Tests\Feature;

use App\Enums\ClientAccessMode;
use App\Enums\UserRole;
use App\Jobs\NotifyClientLogoutJob;
use App\Models\ClientMeta;
use App\Models\Group;
use App\Models\Stage;
use App\Models\Token;
use App\Models\User;
use App\Services\GroupService;
use App\Services\UserService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\RefreshToken;
use Tests\TestCase;

/**
 * Losing access to an app (group, stage or client-rule change) must sign the
 * user out of it: its tokens revoked and the app sent a back-channel logout.
 */
class RevokeLostAccessTest extends TestCase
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
        Queue::fake();
    }

    private function stage(string $code): Stage
    {
        return Stage::firstOrCreate(['code' => $code], ['name' => ucfirst($code)]);
    }

    private function makeUser(?Stage $stage = null): User
    {
        return User::factory()->create(['stage_id' => ($stage ?? $this->stage('adult'))->id])->fresh();
    }

    /** An app restricted by $mode, with a back-channel logout URI. */
    private function app(ClientAccessMode $mode): Client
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

    private function meta(Client $client): ClientMeta
    {
        return ClientMeta::where('oauth_client_id', $client->getKey())->firstOrFail();
    }

    /** An active access token (plus refresh token) for $user at $client. */
    private function tokenFor(User $user, Client $client): Token
    {
        $token = Token::forceCreate([
            'id' => Str::random(80),
            'user_id' => $user->id,
            'client_id' => $client->getKey(),
            'name' => null,
            'scopes' => [],
            'revoked' => false,
            'expires_at' => now()->addHour(),
        ]);

        RefreshToken::forceCreate([
            'id' => Str::random(80),
            'access_token_id' => $token->id,
            'revoked' => false,
            'expires_at' => now()->addDays(30),
        ]);

        return $token;
    }

    private function assertRevoked(Token $token): void
    {
        $this->assertTrue((bool) $token->fresh()->revoked, 'access token should be revoked');
        $this->assertTrue((bool) RefreshToken::where('access_token_id', $token->id)->value('revoked'), 'refresh token should be revoked');
    }

    private function assertActive(Token $token): void
    {
        $this->assertFalse((bool) $token->fresh()->revoked, 'access token should still be active');
    }

    public function test_removing_a_user_from_the_only_allowed_group_signs_them_out_of_that_app(): void
    {
        $user = $this->makeUser();
        $choir = Group::create(['name' => 'Choir']);
        $user->groups()->attach($choir->id);

        $choirApp = $this->app(ClientAccessMode::Group);
        $this->meta($choirApp)->groups()->attach($choir->id);
        $openApp = $this->app(ClientAccessMode::All);

        $choirToken = $this->tokenFor($user, $choirApp);
        $openToken = $this->tokenFor($user, $openApp);

        app(UserService::class)->removeFromGroup($user, $choir->id);

        $this->assertRevoked($choirToken);
        $this->assertActive($openToken);
        Queue::assertPushed(NotifyClientLogoutJob::class, 1);
    }

    public function test_user_still_in_another_allowed_group_keeps_access(): void
    {
        $user = $this->makeUser();
        $choir = Group::create(['name' => 'Choir']);
        $band = Group::create(['name' => 'Band']);
        $user->groups()->attach([$choir->id, $band->id]);

        $app = $this->app(ClientAccessMode::Group);
        $this->meta($app)->groups()->attach([$choir->id, $band->id]);
        $token = $this->tokenFor($user, $app);

        app(UserService::class)->removeFromGroup($user, $choir->id);

        $this->assertActive($token);
        Queue::assertNothingPushed();
    }

    public function test_deleting_a_group_signs_its_members_out_of_group_restricted_apps(): void
    {
        $user = $this->makeUser();
        $choir = Group::create(['name' => 'Choir']);
        $user->groups()->attach($choir->id);

        $app = $this->app(ClientAccessMode::Group);
        $this->meta($app)->groups()->attach($choir->id);
        $token = $this->tokenFor($user, $app);

        app(GroupService::class)->delete($choir);

        $this->assertRevoked($token);
    }

    public function test_changing_a_users_stage_signs_them_out_of_stage_restricted_apps(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);
        $youth = $this->stage('youth');
        $adult = $this->stage('adult');
        $user = $this->makeUser($youth);

        $youthApp = $this->app(ClientAccessMode::Stage);
        $this->meta($youthApp)->stages()->attach($youth->id);
        $token = $this->tokenFor($user, $youthApp);

        app(UserService::class)->updateDetails($user, [
            'name' => $user->name,
            'email' => $user->email,
            'stage_id' => $adult->id,
            'role' => UserRole::User->value,
        ]);

        $this->assertRevoked($token);
    }

    public function test_restricting_an_app_signs_out_users_its_new_rules_exclude(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);
        $superAdmin = User::factory()->create(['stage_id' => $this->stage('adult')->id, 'role' => UserRole::SuperAdmin]);
        $superAdmin->assignRole(UserRole::SuperAdmin->value);

        $kept = $this->makeUser();
        $dropped = $this->makeUser();
        $app = $this->app(ClientAccessMode::All);
        $keptToken = $this->tokenFor($kept, $app);
        $droppedToken = $this->tokenFor($dropped, $app);

        $this->actingAs($superAdmin->fresh())
            ->put(route('admin.clients.update', $app->getKey()), [
                'name' => $app->name,
                'redirect' => 'https://app.example/callback',
                'access_mode' => 'specific',
                'user_ids' => [$kept->id],
                'is_internal' => false,
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $this->assertActive($keptToken);
        $this->assertRevoked($droppedToken);
    }

    public function test_tokens_for_clients_without_access_rules_are_left_alone(): void
    {
        $user = $this->makeUser();
        $mobile = app(ClientRepository::class)->createPersonalAccessGrantClient('Mobile', 'users');
        $token = $this->tokenFor($user, $mobile);

        $this->assertSame(0, app(\App\Services\OAuthClientService::class)->revokeLostAccess($user));
        $this->assertActive($token);
    }

    protected function tearDown(): void
    {
        if ($this->app !== null) {
            Cache::flush();
        }

        parent::tearDown();
    }
}
