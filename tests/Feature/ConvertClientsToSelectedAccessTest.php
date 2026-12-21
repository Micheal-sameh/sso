<?php

namespace Tests\Feature;

use App\Enums\ClientAccessMode;
use App\Enums\ServiceRole;
use App\Models\ClientMeta;
use App\Models\Group;
use App\Models\Service;
use App\Models\Stage;
use App\Models\User;
use App\Services\ClientAccessService;
use Illuminate\Support\Str;
use Laravel\Passport\ClientRepository;
use Tests\MysqlFeatureTestCase;

/** The one-time `clients:convert-to-selected` job for live data. */
class ConvertClientsToSelectedAccessTest extends MysqlFeatureTestCase
{
    private function app(ClientAccessMode $mode, ?ServiceRole $role = null): ClientMeta
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('App '.Str::random(4), ['https://app.example/callback']);

        return ClientMeta::create([
            'oauth_client_id' => $client->getKey(),
            'app_name' => $client->name,
            'access_mode' => $mode,
            'service_role' => $role,
            'is_internal' => false,
        ]);
    }

    private function canAccess(User $user, string $clientId): bool
    {
        $meta = ClientMeta::with(['stages', 'allowedUsers', 'groups', 'services', 'excludedUsers'])->where('oauth_client_id', $clientId)->firstOrFail();

        return app(ClientAccessService::class)->userCanAccess($user->fresh(), $meta);
    }

    /** Users who each match exactly one way in, plus one who matches none. */
    private function people(): array
    {
        $stage = Stage::firstOrCreate(['code' => 'youth'], ['name' => 'Youth']);
        $group = Group::factory()->create();
        $service = Service::factory()->create();

        $byStage = $this->makeUser();
        $byStage->update(['stage_id' => $stage->id]);
        $byGroup = $this->makeUser();
        $byGroup->groups()->attach($group);
        $byServant = $this->makeUser();
        $byServant->services()->attach($service, ['role' => 'servant']);
        $byStudent = $this->makeUser();
        $byStudent->services()->attach($service, ['role' => 'student']);
        $byUser = $this->makeUser();

        return compact('stage', 'group', 'service', 'byStage', 'byGroup', 'byServant', 'byStudent', 'byUser') + ['nobody' => $this->makeUser()];
    }

    public function test_dry_run_shows_the_apps_and_changes_nothing(): void
    {
        $meta = $this->app(ClientAccessMode::Group);

        $this->artisan('clients:convert-to-selected', ['--dry-run' => true])
            ->expectsOutputToContain($meta->app_name)
            ->expectsOutputToContain('Nothing was changed')
            ->assertSuccessful();

        $this->assertSame(ClientAccessMode::Group, $meta->fresh()->access_mode);
    }

    public function test_it_converts_every_single_target_mode_without_changing_who_gets_in(): void
    {
        $p = $this->people();
        $apps = [
            'stage' => $this->app(ClientAccessMode::Stage),
            'specific' => $this->app(ClientAccessMode::Specific),
            'group' => $this->app(ClientAccessMode::Group),
            'service' => $this->app(ClientAccessMode::Service, ServiceRole::Servant),
        ];
        $apps['stage']->stages()->attach($p['stage']->id);
        $apps['specific']->allowedUsers()->attach($p['byUser']->id);
        $apps['group']->groups()->attach($p['group']->id);
        $apps['service']->services()->attach($p['service']->id);

        $people = array_filter($p, fn ($v) => $v instanceof User);
        $before = [];
        foreach ($apps as $mode => $meta) {
            foreach ($people as $name => $user) {
                $before[$mode][$name] = $this->canAccess($user, $meta->oauth_client_id);
            }
        }

        $this->artisan('clients:convert-to-selected', ['--force' => true])->assertSuccessful();

        foreach ($apps as $mode => $meta) {
            $this->assertSame(ClientAccessMode::Selected, $meta->fresh()->access_mode, $mode);
            foreach ($people as $name => $user) {
                $this->assertSame($before[$mode][$name], $this->canAccess($user, $meta->oauth_client_id), "$mode app, $name");
            }
        }
        // The servant-only limit survives, so a student is still kept out.
        $this->assertFalse($this->canAccess($p['byStudent'], $apps['service']->oauth_client_id));
        $this->assertTrue($this->canAccess($p['byServant'], $apps['service']->oauth_client_id));
    }

    public function test_leftover_lists_are_cleared_so_converting_cannot_let_anyone_new_in(): void
    {
        $p = $this->people();
        // A group app that still carries a stage list and a service list from an older mode.
        $meta = $this->app(ClientAccessMode::Group);
        $meta->groups()->attach($p['group']->id);
        $meta->stages()->attach($p['stage']->id);
        $meta->services()->attach($p['service']->id);

        $this->assertFalse($this->canAccess($p['byStage'], $meta->oauth_client_id));
        $this->assertFalse($this->canAccess($p['byServant'], $meta->oauth_client_id));

        $this->artisan('clients:convert-to-selected', ['--dry-run' => true])
            ->expectsOutputToContain('stages (1)')
            ->expectsOutputToContain('services (1)');

        $this->artisan('clients:convert-to-selected', ['--force' => true])->assertSuccessful();

        $this->assertFalse($this->canAccess($p['byStage'], $meta->oauth_client_id), 'stage list must not start applying');
        $this->assertFalse($this->canAccess($p['byServant'], $meta->oauth_client_id), 'service list must not start applying');
        $this->assertTrue($this->canAccess($p['byGroup'], $meta->oauth_client_id));
        $this->assertCount(0, $meta->fresh()->stages);
        $this->assertCount(0, $meta->fresh()->services);
    }

    public function test_apps_on_other_modes_are_left_alone(): void
    {
        $all = $this->app(ClientAccessMode::All);
        $except = $this->app(ClientAccessMode::AllExceptUsers);
        $selected = $this->app(ClientAccessMode::Selected);

        $this->artisan('clients:convert-to-selected', ['--force' => true])
            ->expectsOutputToContain('Nothing to convert')
            ->assertSuccessful();

        $this->assertSame(ClientAccessMode::All, $all->fresh()->access_mode);
        $this->assertSame(ClientAccessMode::AllExceptUsers, $except->fresh()->access_mode);
        $this->assertSame(ClientAccessMode::Selected, $selected->fresh()->access_mode);
    }

    public function test_declining_the_confirmation_changes_nothing(): void
    {
        $meta = $this->app(ClientAccessMode::Stage);

        $this->artisan('clients:convert-to-selected')
            ->expectsConfirmation('Convert 1 app(s) to "Selected people"?', 'no')
            ->assertFailed();

        $this->assertSame(ClientAccessMode::Stage, $meta->fresh()->access_mode);
    }

    public function test_running_it_twice_is_harmless(): void
    {
        $meta = $this->app(ClientAccessMode::Stage);

        $this->artisan('clients:convert-to-selected', ['--force' => true])->assertSuccessful();
        $this->artisan('clients:convert-to-selected', ['--force' => true])->expectsOutputToContain('Nothing to convert')->assertSuccessful();

        $this->assertSame(ClientAccessMode::Selected, $meta->fresh()->access_mode);
    }
}
