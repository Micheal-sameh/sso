<?php

namespace Tests\Feature;

use App\Enums\ClientAccessMode;
use App\Enums\ServiceRole;
use App\Enums\UserRole;
use App\Jobs\NotifyClientLogoutJob;
use App\Jobs\NotifyClientUserUpdatedJob;
use App\Models\ClientMeta;
use App\Models\Group;
use App\Models\Service;
use App\Models\Stage;
use App\Models\Token;
use App\Models\User;
use App\Services\ClientAccessService;
use App\Services\ClientClaimsService;
use App\Services\OAuthClientService;
use App\Services\ServiceService;
use App\Services\UserService;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use Laravel\Passport\RefreshToken;
use Tests\MysqlFeatureTestCase;

/**
 * Services in the OAuth clients: restricting an app to a service (optionally
 * to its servants or students), signing people out when they lose that, and
 * the per-app switches for sending groups and services.
 */
class ClientServicesTest extends MysqlFeatureTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Queue::fake();
    }

    private function app(ClientAccessMode $mode = ClientAccessMode::All, array $meta = []): Client
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('App '.Str::random(4), ['https://app.example/callback']);

        ClientMeta::create([
            'oauth_client_id' => $client->getKey(),
            'app_name' => $client->name,
            'access_mode' => $mode,
            'logout_uri' => 'https://app.example/logout',
            'logout_secret' => Str::random(40),
            'is_internal' => false,
            ...$meta,
        ]);

        return $client;
    }

    private function meta(Client $client): ClientMeta
    {
        return ClientMeta::with('services')->where('oauth_client_id', $client->getKey())->firstOrFail();
    }

    private function serviceApp(Service $service, ?ServiceRole $role = null): ClientMeta
    {
        $client = $this->app(ClientAccessMode::Service, ['service_role' => $role]);
        $this->meta($client)->services()->attach($service->id);

        return $this->meta($client);
    }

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

    private function can(User $user, ClientMeta $meta): bool
    {
        return app(ClientAccessService::class)->userCanAccess($user->fresh(), $meta);
    }

    public function test_service_mode_lets_only_members_of_the_chosen_service_in(): void
    {
        $service = Service::factory()->create();
        $meta = $this->serviceApp($service);
        $member = $this->makeUser();
        $outsider = $this->makeUser();
        $service->users()->attach($member, ['role' => 'student']);
        Service::factory()->create()->users()->attach($outsider, ['role' => 'servant']);

        $this->assertTrue($this->can($member, $meta));
        $this->assertFalse($this->can($outsider, $meta));
    }

    public function test_service_mode_can_be_limited_to_servants_or_students(): void
    {
        $service = Service::factory()->create();
        $servant = $this->makeUser();
        $student = $this->makeUser();
        $service->users()->attach($servant, ['role' => 'servant']);
        $service->users()->attach($student, ['role' => 'student']);

        $servantsOnly = $this->serviceApp($service, ServiceRole::Servant);
        $studentsOnly = $this->serviceApp($service, ServiceRole::Student);
        $either = $this->serviceApp($service);

        $this->assertTrue($this->can($servant, $servantsOnly));
        $this->assertFalse($this->can($student, $servantsOnly));
        $this->assertTrue($this->can($student, $studentsOnly));
        $this->assertFalse($this->can($servant, $studentsOnly));
        $this->assertTrue($this->can($servant, $either));
        $this->assertTrue($this->can($student, $either));
    }

    public function test_a_servant_in_one_service_is_not_let_in_by_being_a_student_in_another(): void
    {
        $servicesApp = Service::factory()->create();
        $other = Service::factory()->create();
        $meta = $this->serviceApp($servicesApp, ServiceRole::Servant);
        $user = $this->makeUser();
        $servicesApp->users()->attach($user, ['role' => 'student']);
        $other->users()->attach($user, ['role' => 'servant']);

        $this->assertFalse($this->can($user, $meta));
    }

    public function test_the_apps_list_only_shows_service_apps_the_user_qualifies_for(): void
    {
        $service = Service::factory()->create();
        $client = $this->app(ClientAccessMode::Service);
        $this->meta($client)->services()->attach($service->id);
        $this->meta($client)->update(['homepage_url' => 'https://app.example']);
        $member = $this->makeUser();
        $outsider = $this->makeUser();
        $service->users()->attach($member, ['role' => 'servant']);

        $this->assertCount(1, app(ClientAccessService::class)->accessibleApps($member->fresh()));
        $this->assertCount(0, app(ClientAccessService::class)->accessibleApps($outsider->fresh()));
    }

    public function test_removing_a_user_from_the_service_signs_them_out_of_its_app(): void
    {
        $service = Service::factory()->create();
        $app = $this->serviceApp($service);
        $user = $this->makeUser();
        $service->users()->attach($user, ['role' => 'student']);
        $token = $this->tokenFor($user, Client::find($app->oauth_client_id));
        $openToken = $this->tokenFor($user, $this->app());

        app(ServiceService::class)->unassign($service, $user);

        $this->assertTrue((bool) $token->fresh()->revoked);
        $this->assertFalse((bool) $openToken->fresh()->revoked);
        Queue::assertPushed(NotifyClientLogoutJob::class, 1);
    }

    public function test_switching_role_signs_them_out_of_an_app_limited_to_the_other_role(): void
    {
        $service = Service::factory()->create();
        $app = $this->serviceApp($service, ServiceRole::Servant);
        $user = $this->makeUser();
        $service->users()->attach($user, ['role' => 'servant']);
        $token = $this->tokenFor($user, Client::find($app->oauth_client_id));

        app(ServiceService::class)->assign($service, $user, ServiceRole::Student);

        $this->assertTrue((bool) $token->fresh()->revoked);
    }

    public function test_keeping_a_qualifying_role_keeps_the_session(): void
    {
        $service = Service::factory()->create();
        $app = $this->serviceApp($service);
        $user = $this->makeUser();
        $service->users()->attach($user, ['role' => 'student']);
        $token = $this->tokenFor($user, Client::find($app->oauth_client_id));

        app(ServiceService::class)->assign($service, $user, ServiceRole::Servant);

        $this->assertFalse((bool) $token->fresh()->revoked);
        Queue::assertNothingPushed();
    }

    public function test_deleting_a_service_signs_its_members_out_of_service_restricted_apps(): void
    {
        $service = Service::factory()->create();
        $app = $this->serviceApp($service);
        $user = $this->makeUser();
        $service->users()->attach($user, ['role' => 'servant']);
        $token = $this->tokenFor($user, Client::find($app->oauth_client_id));

        app(ServiceService::class)->delete($service);

        $this->assertTrue((bool) $token->fresh()->revoked);
    }

    public function test_an_app_sends_groups_by_default_and_no_services(): void
    {
        $user = $this->makeUser();
        $user->groups()->attach(Group::factory()->create());
        $user->services()->attach(Service::factory()->create(), ['role' => 'servant']);
        $meta = $this->meta($this->app());

        $claims = app(ClientClaimsService::class)->forClient($meta, $user->fresh());

        $this->assertCount(1, $claims['groups']);
        $this->assertArrayNotHasKey('services', $claims);
    }

    public function test_one_app_can_get_services_without_groups_and_another_both(): void
    {
        $user = $this->makeUser();
        $user->groups()->attach(Group::factory()->create());
        $choir = Service::factory()->create(['name' => 'Choir']);
        $school = Service::factory()->create(['name' => 'Sunday School']);
        $user->services()->attach($choir, ['role' => 'servant']);
        $user->services()->attach($school, ['role' => 'student']);

        $servicesOnly = $this->meta($this->app(meta: ['share_groups' => false, 'share_services' => true]));
        $both = $this->meta($this->app(meta: ['share_groups' => true, 'share_services' => true]));
        $neither = $this->meta($this->app(meta: ['share_groups' => false, 'share_services' => false]));
        $claims = app(ClientClaimsService::class);

        $onlyServices = $claims->forClient($servicesOnly, $user->fresh());
        $this->assertArrayNotHasKey('groups', $onlyServices);
        $this->assertSame(
            [['id' => $choir->id, 'name' => 'Choir', 'role' => 'servant'], ['id' => $school->id, 'name' => 'Sunday School', 'role' => 'student']],
            $onlyServices['services'],
        );

        $bothClaims = $claims->forClient($both, $user->fresh());
        $this->assertCount(1, $bothClaims['groups']);
        $this->assertCount(2, $bothClaims['services']);

        $none = $claims->forClient($neither, $user->fresh());
        $this->assertArrayNotHasKey('groups', $none);
        $this->assertArrayNotHasKey('services', $none);
    }

    private function userWithAffiliations(): User
    {
        $user = $this->makeUser();
        $user->groups()->attach(Group::factory()->create());
        $user->services()->attach(Service::factory()->create(['name' => 'Choir']), ['role' => 'servant']);

        return $user;
    }

    public function test_userinfo_gives_an_internal_app_services_without_groups_when_its_switches_say_so(): void
    {
        $user = $this->userWithAffiliations();
        $client = $this->app(meta: ['is_internal' => true, 'share_groups' => false, 'share_services' => true]);
        Passport::actingAs($user, ['openid'], 'api', $client);

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        $this->assertArrayNotHasKey('groups', $data);
        $this->assertSame([['id' => $data['services'][0]['id'], 'name' => 'Choir', 'role' => 'servant']], $data['services']);
        $this->assertArrayHasKey('stage', $data);
    }

    public function test_userinfo_gives_another_internal_app_both(): void
    {
        $user = $this->userWithAffiliations();
        $client = $this->app(meta: ['is_internal' => true, 'share_groups' => true, 'share_services' => true]);
        Passport::actingAs($user, ['openid'], 'api', $client);

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        $this->assertCount(1, $data['groups']);
        $this->assertCount(1, $data['services']);
    }

    public function test_a_third_party_app_never_gets_groups_or_services_whatever_its_switches(): void
    {
        $user = $this->userWithAffiliations();
        $client = $this->app(meta: ['is_internal' => false, 'share_groups' => true, 'share_services' => true]);
        Passport::actingAs($user, ['openid', 'profile', 'email', 'membership'], 'api', $client);

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        $this->assertArrayNotHasKey('groups', $data);
        $this->assertArrayNotHasKey('services', $data);
    }

    public function test_user_updated_notifications_follow_each_apps_switches(): void
    {
        $user = $this->userWithAffiliations();
        $servicesOnly = $this->app(meta: ['is_internal' => true, 'share_groups' => false, 'share_services' => true]);
        $both = $this->app(meta: ['is_internal' => true, 'share_groups' => true, 'share_services' => true]);

        foreach ([$servicesOnly, $both] as $client) {
            $this->tokenFor($user, $client);
        }

        app(OAuthClientService::class)->notifyClientsUserUpdated($user);

        $payloads = [];
        Queue::assertPushed(NotifyClientUserUpdatedJob::class, function (NotifyClientUserUpdatedJob $job) use (&$payloads) {
            $read = fn (string $p) => (new \ReflectionProperty($job, $p))->getValue($job);
            $payloads[$read('clientId')] = $read('userInfo');

            return true;
        });

        $this->assertArrayNotHasKey('groups', $payloads[(string) $servicesOnly->getKey()]);
        $this->assertCount(1, $payloads[(string) $servicesOnly->getKey()]['services']);
        $this->assertCount(1, $payloads[(string) $both->getKey()]['groups']);
        $this->assertCount(1, $payloads[(string) $both->getKey()]['services']);
    }

    public function test_super_admin_can_register_a_service_restricted_client_with_data_switches(): void
    {
        $service = Service::factory()->create();
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), [
            'name' => 'School App',
            'redirect' => 'https://school.example/callback',
            'access_mode' => 'service',
            'service_ids' => [$service->id],
            'service_role' => 'student',
            'share_groups' => false,
            'share_services' => true,
        ])->assertRedirect(route('admin.clients.index'));

        $meta = ClientMeta::with('services')->where('app_name', 'School App')->sole();
        $this->assertSame(ClientAccessMode::Service, $meta->access_mode);
        $this->assertSame(ServiceRole::Student, $meta->service_role);
        $this->assertSame([$service->id], $meta->services->pluck('id')->all());
        $this->assertFalse($meta->share_groups);
        $this->assertTrue($meta->share_services);
    }

    private function selectedApp(): ClientMeta
    {
        return $this->meta($this->app(ClientAccessMode::Selected));
    }

    public function test_selected_mode_lets_in_anyone_who_matches_any_chosen_stage_user_group_or_service(): void
    {
        $meta = $this->selectedApp();
        $stage = Stage::firstOrCreate(['code' => 'youth'], ['name' => 'Youth']);
        $group = Group::factory()->create();
        $service = Service::factory()->create();
        $meta->stages()->attach($stage->id);
        $meta->groups()->attach($group->id);
        $meta->services()->attach($service->id);

        $byStage = $this->makeUser();
        $byStage->update(['stage_id' => $stage->id]);
        $byGroup = $this->makeUser();
        $byGroup->groups()->attach($group);
        $byService = $this->makeUser();
        $byService->services()->attach($service, ['role' => 'student']);
        $byUser = $this->makeUser();
        $meta->allowedUsers()->attach($byUser->id);
        $outsider = $this->makeUser();

        $meta = $this->meta(Client::find($meta->oauth_client_id))->load(['stages', 'groups', 'allowedUsers']);

        foreach ([$byStage, $byGroup, $byService, $byUser] as $user) {
            $this->assertTrue($this->can($user, $meta), 'should be let in: '.$user->name);
        }
        $this->assertFalse($this->can($outsider, $meta));
    }

    public function test_selected_mode_with_nothing_chosen_lets_nobody_in(): void
    {
        $meta = $this->selectedApp();

        $this->assertFalse($this->can($this->makeUser(), $meta));
    }

    public function test_the_role_limit_only_narrows_the_services_part_of_selected_mode(): void
    {
        $client = $this->app(ClientAccessMode::Selected, ['service_role' => ServiceRole::Servant]);
        $service = Service::factory()->create();
        $group = Group::factory()->create();
        $this->meta($client)->services()->attach($service->id);
        $this->meta($client)->groups()->attach($group->id);
        $meta = $this->meta($client)->load(['groups', 'allowedUsers', 'stages']);

        $student = $this->makeUser();
        $student->services()->attach($service, ['role' => 'student']);
        $studentInGroup = $this->makeUser();
        $studentInGroup->services()->attach($service, ['role' => 'student']);
        $studentInGroup->groups()->attach($group);

        $this->assertFalse($this->can($student, $meta));
        $this->assertTrue($this->can($studentInGroup, $meta));
    }

    public function test_losing_one_way_in_keeps_the_session_while_another_remains(): void
    {
        $client = $this->app(ClientAccessMode::Selected);
        $service = Service::factory()->create();
        $group = Group::factory()->create();
        $this->meta($client)->services()->attach($service->id);
        $this->meta($client)->groups()->attach($group->id);
        $user = $this->makeUser();
        $user->services()->attach($service, ['role' => 'student']);
        $user->groups()->attach($group);
        $token = $this->tokenFor($user, $client);

        app(ServiceService::class)->unassign($service, $user);
        $this->assertFalse((bool) $token->fresh()->revoked, 'still in the group');

        app(UserService::class)->removeFromGroup($user, $group->id);
        $this->assertTrue((bool) $token->fresh()->revoked, 'no way in left');
    }

    public function test_selected_mode_saves_stages_users_groups_and_services_together(): void
    {
        $stage = Stage::firstOrCreate(['code' => 'adult'], ['name' => 'Adult']);
        $group = Group::factory()->create();
        $service = Service::factory()->create();
        $user = $this->makeUser();
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), [
            'name' => 'Mixed App',
            'redirect' => 'https://mixed.example/callback',
            'access_mode' => 'selected',
            'stage_ids' => [$stage->id],
            'user_ids' => [$user->id],
            'group_ids' => [$group->id],
            'service_ids' => [$service->id],
            'service_role' => 'servant',
        ])->assertRedirect(route('admin.clients.index'));

        $meta = ClientMeta::with(['stages', 'allowedUsers', 'groups', 'services'])->where('app_name', 'Mixed App')->sole();
        $this->assertSame(ClientAccessMode::Selected, $meta->access_mode);
        $this->assertSame([$stage->id], $meta->stages->pluck('id')->all());
        $this->assertSame([$user->id], $meta->allowedUsers->pluck('id')->all());
        $this->assertSame([$group->id], $meta->groups->pluck('id')->all());
        $this->assertSame([$service->id], $meta->services->pluck('id')->all());
        $this->assertSame(ServiceRole::Servant, $meta->service_role);
    }

    public function test_selected_mode_needs_at_least_one_choice(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), [
            'name' => 'Mixed App',
            'redirect' => 'https://mixed.example/callback',
            'access_mode' => 'selected',
        ])->assertSessionHasErrors('access_mode');

        $this->assertDatabaseMissing('client_meta', ['app_name' => 'Mixed App']);
    }

    public function test_a_single_target_client_can_be_switched_to_selected_keeping_its_list(): void
    {
        $group = Group::factory()->create();
        $service = Service::factory()->create();
        $client = $this->app(ClientAccessMode::Group);
        $this->meta($client)->groups()->attach($group->id);
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->put(route('admin.clients.update', $client->getKey()), [
            'name' => 'Mixed App',
            'redirect' => 'https://mixed.example/callback',
            'access_mode' => 'selected',
            'group_ids' => [$group->id],
            'service_ids' => [$service->id],
        ])->assertRedirect(route('admin.clients.index'));

        $meta = $this->meta($client);
        $this->assertSame(ClientAccessMode::Selected, $meta->access_mode);
        $this->assertSame([$group->id], $meta->groups->pluck('id')->all());
        $this->assertSame([$service->id], $meta->services->pluck('id')->all());
    }

    public function test_service_mode_requires_a_service_and_a_valid_role(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);
        $payload = ['name' => 'School App', 'redirect' => 'https://school.example/callback', 'access_mode' => 'service'];

        $this->post(route('admin.clients.store'), $payload)->assertSessionHasErrors('service_ids');
        $this->post(route('admin.clients.store'), [...$payload, 'service_ids' => [999999]])->assertSessionHasErrors('service_ids.0');
        $this->post(route('admin.clients.store'), [...$payload, 'service_ids' => [Service::factory()->create()->id], 'service_role' => 'teacher'])
            ->assertSessionHasErrors('service_role');
    }

    public function test_leaving_service_mode_clears_the_services_and_role(): void
    {
        $service = Service::factory()->create();
        $app = $this->serviceApp($service, ServiceRole::Servant);
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->put(route('admin.clients.update', $app->oauth_client_id), [
            'name' => 'School App',
            'redirect' => 'https://school.example/callback',
            'access_mode' => 'all',
            'service_role' => 'servant',
        ])->assertRedirect(route('admin.clients.index'));

        $meta = $this->meta(Client::find($app->oauth_client_id));
        $this->assertCount(0, $meta->services);
        $this->assertNull($meta->service_role);
    }
}
