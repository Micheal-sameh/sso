<?php

namespace Tests\Feature;

use App\Enums\ClientAccessMode;
use App\Enums\UserClaim;
use App\Enums\UserRole;
use App\Jobs\NotifyClientUserUpdatedJob;
use App\Models\ClientMeta;
use App\Models\Group;
use App\Models\Service;
use App\Models\Token;
use App\Models\User;
use App\Services\ClientClaimsService;
use App\Services\OAuthClientService;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use Tests\MysqlFeatureTestCase;

/** The user fields each OAuth client is sent, chosen per app by an admin. */
class ClientSharedClaimsTest extends MysqlFeatureTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Queue::fake();
    }

    private function app(array $meta = []): Client
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('App '.Str::random(4), ['https://app.example/callback']);

        ClientMeta::create([
            'oauth_client_id' => $client->getKey(),
            'app_name' => $client->name,
            'access_mode' => ClientAccessMode::All,
            'logout_uri' => 'https://app.example/logout',
            'logout_secret' => Str::random(40),
            'is_internal' => false,
            ...$meta,
        ]);

        return $client;
    }

    private function meta(Client $client): ClientMeta
    {
        return ClientMeta::where('oauth_client_id', $client->getKey())->firstOrFail();
    }

    private function claimsFor(Client $client, User $user): array
    {
        return app(ClientClaimsService::class)->forClient($this->meta($client), $user->fresh());
    }

    private function userWithAffiliations(): User
    {
        $user = $this->makeUser();
        $user->groups()->attach(Group::factory()->create(['abbreviation' => 'VOL']));
        $user->services()->attach(Service::factory()->create(['name' => 'Choir', 'abbreviation' => 'CH']), ['role' => 'servant']);

        return $user;
    }

    public function test_an_internal_app_never_configured_gets_name_phone_and_membership_code(): void
    {
        $claims = $this->claimsFor($this->app(['is_internal' => true]), $this->userWithAffiliations());

        $this->assertEqualsCanonicalizing(['sub', 'name', 'phone_number', 'membership_code'], array_keys($claims));
    }

    public function test_an_external_app_never_configured_gets_just_the_name(): void
    {
        $claims = $this->claimsFor($this->app(['is_internal' => false]), $this->userWithAffiliations());

        $this->assertEqualsCanonicalizing(['sub', 'name'], array_keys($claims));
    }

    public function test_one_app_can_get_services_without_groups_and_another_both(): void
    {
        $user = $this->userWithAffiliations();
        $servicesOnly = $this->app(['shared_claims' => ['name', 'stage', 'services']]);
        $both = $this->app(['shared_claims' => ['name', 'stage', 'groups', 'services']]);

        $only = $this->claimsFor($servicesOnly, $user);
        $this->assertArrayNotHasKey('groups', $only);
        $this->assertSame([['id' => $only['services'][0]['id'], 'name' => 'Choir', 'abbreviation' => 'CH', 'role' => 'servant']], $only['services']);

        $all = $this->claimsFor($both, $user);
        $this->assertCount(1, $all['groups']);
        $this->assertSame('VOL', $all['groups'][0]['abbreviation']);
        $this->assertCount(1, $all['services']);
    }

    public function test_an_app_without_a_client_record_keeps_the_full_profile(): void
    {
        $user = $this->userWithAffiliations();

        $claims = app(ClientClaimsService::class)->forClient(null, $user->fresh());

        foreach (['name', 'email', 'phone_number', 'membership_code', 'role', 'is_active', 'stage', 'groups'] as $claim) {
            $this->assertArrayHasKey($claim, $claims, $claim);
        }
    }

    public function test_an_app_gets_exactly_the_fields_the_admin_chose_plus_sub(): void
    {
        $user = $this->userWithAffiliations();
        $app = $this->app(['shared_claims' => ['name', 'membership_code']]);

        $claims = $this->claimsFor($app, $user);

        $this->assertEqualsCanonicalizing(['sub', 'name', 'membership_code'], array_keys($claims));
        $this->assertSame($user->uuid, $claims['sub']);
    }

    public function test_an_app_with_nothing_chosen_still_gets_the_user_id_and_name(): void
    {
        $claims = $this->claimsFor($this->app(['shared_claims' => []]), $this->userWithAffiliations());

        $this->assertEqualsCanonicalizing(['sub', 'name'], array_keys($claims));
    }

    public function test_the_client_page_lists_every_shareable_field_with_its_defaults(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->get(route('admin.clients.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('claimOptions', function ($options) {
                    $options = collect($options)->keyBy('value');

                    return $options->keys()->all() === UserClaim::values()
                        && $options['name']['required_internal'] && $options['name']['required_external']
                        && $options['phone_number']['required_internal'] && ! $options['phone_number']['required_external']
                        && $options['membership_code']['required_internal'] && ! $options['membership_code']['required_external']
                        && ! $options['services']['required_internal'] && ! $options['groups']['required_internal']
                        && ! $options->has('role') && ! $options->has('is_active') && ! $options->has('mfa_enabled')
                        && ! $options->has('is_admin') && ! $options->has('email_verified') && ! $options->has('created_at') && ! $options->has('updated_at');
                }));
    }

    public function test_userinfo_follows_an_internal_apps_choice(): void
    {
        $user = $this->userWithAffiliations();
        $client = $this->app(['is_internal' => true, 'shared_claims' => ['name', 'stage', 'services']]);
        Passport::actingAs($user, ['openid'], 'api', $client);

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        // Chose name, stage and services; an internal app is also always sent its phone number and membership code.
        $this->assertEqualsCanonicalizing(['sub', 'aud', 'name', 'phone_number', 'membership_code', 'stage', 'services'], array_keys($data));
        $this->assertCount(1, $data['services']);
    }

    public function test_a_third_party_app_is_limited_by_consent_and_its_choice_together(): void
    {
        $user = $this->userWithAffiliations();
        // Chose email and groups and services, but consented only to name via "profile".
        $client = $this->app(['shared_claims' => ['email', 'groups', 'services', 'name']]);
        Passport::actingAs($user, ['openid', 'profile'], 'api', $client);

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        $this->assertEqualsCanonicalizing(['sub', 'aud', 'name'], array_keys($data));
    }

    public function test_a_choice_can_hold_a_third_party_app_below_what_the_user_consented_to(): void
    {
        $user = $this->userWithAffiliations();
        $client = $this->app(['shared_claims' => ['name']]);
        Passport::actingAs($user, ['openid', 'profile', 'email', 'membership'], 'api', $client);

        $data = $this->getJson('/api/userinfo')->assertOk()->json('data');

        $this->assertEqualsCanonicalizing(['sub', 'aud', 'name'], array_keys($data));
    }

    public function test_userinfo_names_the_client_the_token_was_issued_to_whatever_the_app_chose_to_receive(): void
    {
        $user = $this->userWithAffiliations();

        foreach ([['shared_claims' => ['name']], ['is_internal' => true]] as $meta) {
            $client = $this->app($meta);
            Passport::actingAs($user, ['openid'], 'api', $client);

            $this->getJson('/api/userinfo')->assertOk()->assertJsonPath('data.aud', (string) $client->getKey());
        }
    }

    public function test_user_updated_notifications_follow_each_apps_choice(): void
    {
        $user = $this->userWithAffiliations();
        $servicesOnly = $this->app(['is_internal' => true, 'shared_claims' => ['name', 'services']]);
        $both = $this->app(['is_internal' => true, 'shared_claims' => ['name', 'groups', 'services']]);

        foreach ([$servicesOnly, $both] as $client) {
            Token::forceCreate([
                'id' => Str::random(80), 'user_id' => $user->id, 'client_id' => $client->getKey(),
                'name' => null, 'scopes' => [], 'revoked' => false, 'expires_at' => now()->addHour(),
            ]);
        }

        app(OAuthClientService::class)->notifyClientsUserUpdated($user);

        $payloads = [];
        Queue::assertPushed(NotifyClientUserUpdatedJob::class, function (NotifyClientUserUpdatedJob $job) use (&$payloads) {
            $read = fn (string $p) => (new \ReflectionProperty($job, $p))->getValue($job);
            $payloads[$read('clientId')] = $read('userInfo');

            return true;
        });

        $required = ['sub', 'name', 'phone_number', 'membership_code'];
        $this->assertEqualsCanonicalizing([...$required, 'services'], array_keys($payloads[(string) $servicesOnly->getKey()]));
        $this->assertEqualsCanonicalizing([...$required, 'groups', 'services'], array_keys($payloads[(string) $both->getKey()]));
    }

    public function test_the_admin_can_register_an_app_with_a_chosen_field_list(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), [
            'name' => 'Slim App',
            'redirect' => 'https://slim.example/callback',
            'access_mode' => 'all',
            'shared_claims_customized' => true,
            'shared_claims' => ['name', 'services'],
        ])->assertRedirect(route('admin.clients.index'));

        $this->assertSame(['name', 'services'], ClientMeta::where('app_name', 'Slim App')->sole()->shared_claims);
    }

    public function test_choosing_nothing_keeps_only_what_must_always_be_sent(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        // A multipart form drops an empty list, so the form says it chose one.
        $this->post(route('admin.clients.store'), [
            'name' => 'Bare App',
            'redirect' => 'https://bare.example/callback',
            'access_mode' => 'all',
            'shared_claims_customized' => true,
        ])->assertRedirect(route('admin.clients.index'));

        $meta = ClientMeta::where('app_name', 'Bare App')->sole();
        $this->assertSame(['name'], $meta->shared_claims);
        $this->assertSame(['name'], $meta->sharedClaims());
    }

    public function test_leaving_the_choice_alone_keeps_the_defaults_for_the_kind_of_app(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        foreach (['external' => false, 'internal' => true] as $kind => $internal) {
            $this->post(route('admin.clients.store'), [
                'name' => "Plain $kind",
                'redirect' => 'https://plain.example/callback',
                'access_mode' => 'all',
                'is_internal' => $internal,
            ])->assertRedirect(route('admin.clients.index'));

            $meta = ClientMeta::where('app_name', "Plain $kind")->sole();
            $this->assertNull($meta->shared_claims);
            $this->assertSame(UserClaim::defaults($internal), $meta->sharedClaims());
        }
    }

    public function test_the_default_follows_the_app_when_it_is_switched_between_internal_and_external(): void
    {
        $meta = $this->meta($this->app(['is_internal' => false]));
        $this->assertSame(['name'], $meta->sharedClaims());

        $meta->update(['is_internal' => true]);

        $this->assertSame(['name', 'phone_number', 'membership_code'], $meta->fresh()->sharedClaims());
    }

    public function test_the_fields_that_were_removed_cannot_be_chosen_or_sent(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        foreach (['role', 'is_active', 'is_admin', 'mfa_enabled', 'email_verified', 'created_at', 'updated_at'] as $removed) {
            $this->post(route('admin.clients.store'), [
                'name' => 'Old '.$removed,
                'redirect' => 'https://old.example/callback',
                'access_mode' => 'all',
                'shared_claims_customized' => true,
                'shared_claims' => ['name', $removed],
            ])->assertSessionHasErrors('shared_claims.1');
        }

        // Left over in a stored list, they are ignored.
        $client = $this->app(['shared_claims' => ['name', 'role', 'is_active', 'phone_number']]);
        $this->assertSame(['name', 'phone_number'], $this->meta($client)->sharedClaims());
        $this->assertEqualsCanonicalizing(['sub', 'name', 'phone_number'], array_keys($this->claimsFor($client, $this->makeUser())));
    }

    public function test_the_name_cannot_be_switched_off(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), [
            'name' => 'No Name App',
            'redirect' => 'https://noname.example/callback',
            'access_mode' => 'all',
            'shared_claims_customized' => true,
            'shared_claims' => ['email'],
        ])->assertRedirect(route('admin.clients.index'));

        $meta = ClientMeta::where('app_name', 'No Name App')->sole();
        $this->assertSame(['name', 'email'], $meta->shared_claims);

        // And an older stored list without it still sends it.
        $legacy = $this->app(['shared_claims' => ['email']]);
        $this->assertContains('name', $this->meta($legacy)->sharedClaims());
        $this->assertArrayHasKey('name', $this->claimsFor($legacy, $this->makeUser()));
    }

    public function test_an_internal_app_cannot_switch_off_phone_number_and_membership_code(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), [
            'name' => 'Internal Slim',
            'redirect' => 'https://internal.example/callback',
            'access_mode' => 'all',
            'is_internal' => true,
            'shared_claims_customized' => true,
            'shared_claims' => ['email'],
        ])->assertRedirect(route('admin.clients.index'));

        $internal = ClientMeta::where('app_name', 'Internal Slim')->sole();
        $this->assertEqualsCanonicalizing(['name', 'phone_number', 'membership_code', 'email'], $internal->shared_claims);

        $claims = $this->claimsFor(Client::find($internal->oauth_client_id), $this->makeUser());
        $this->assertEqualsCanonicalizing(['sub', 'name', 'phone_number', 'membership_code', 'email'], array_keys($claims));
    }

    public function test_an_external_app_may_leave_out_phone_number_and_membership_code(): void
    {
        $external = $this->app(['is_internal' => false, 'shared_claims' => ['name']]);

        $this->assertSame(['name'], $this->meta($external)->sharedClaims());
    }

    public function test_editing_an_internal_app_cannot_remove_what_it_must_always_get(): void
    {
        $client = $this->app(['is_internal' => true, 'shared_claims' => ['name', 'phone_number', 'membership_code', 'email']]);
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->put(route('admin.clients.update', $client->getKey()), [
            'name' => 'Internal Slim',
            'redirect' => 'https://internal.example/callback',
            'access_mode' => 'all',
            'is_internal' => true,
            'shared_claims_customized' => true,
            'shared_claims' => ['email'],
        ])->assertRedirect(route('admin.clients.index'));

        $this->assertEqualsCanonicalizing(['name', 'phone_number', 'membership_code', 'email'], $this->meta($client)->shared_claims);
    }

    public function test_switching_an_app_to_internal_adds_its_required_fields_even_to_an_older_list(): void
    {
        $client = $this->app(['is_internal' => false, 'shared_claims' => ['name', 'email']]);
        $this->assertSame(['name', 'email'], $this->meta($client)->sharedClaims());

        $this->meta($client)->update(['is_internal' => true]);

        $this->assertEqualsCanonicalizing(['name', 'email', 'phone_number', 'membership_code'], $this->meta($client)->sharedClaims());
        $this->assertEqualsCanonicalizing(
            ['sub', 'name', 'email', 'phone_number', 'membership_code'],
            array_keys($this->claimsFor($client, $this->makeUser())),
        );
    }

    public function test_an_unknown_field_is_rejected(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), [
            'name' => 'Odd App',
            'redirect' => 'https://odd.example/callback',
            'access_mode' => 'all',
            'shared_claims_customized' => true,
            'shared_claims' => ['name', 'password'],
        ])->assertSessionHasErrors('shared_claims.1');

        $this->assertDatabaseMissing('client_meta', ['app_name' => 'Odd App']);
    }
}
