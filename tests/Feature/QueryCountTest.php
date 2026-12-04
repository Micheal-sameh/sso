<?php

namespace Tests\Feature;

use App\Enums\FamilyRole;
use App\Enums\UserRole;
use App\Models\BirthdayTemplate;
use App\Models\ExternalSyncClient;
use App\Models\Family;
use App\Models\Group;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Tests\MysqlFeatureTestCase;

/**
 * Guards against query-count regressions: list pages must not grow per row,
 * and single-user writes must not reload relations they never use.
 */
class QueryCountTest extends MysqlFeatureTestCase
{
    private function queriesDuring(callable $request): int
    {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $request();
        DB::disableQueryLog();

        return count(DB::getQueryLog());
    }

    /**
     * Each birthday user heads their own family (as father, with one child), so the
     * family.father / family.mother / family.children eager loads run on every page.
     */
    private function addBirthdayUsers(int $count, Group $group): void
    {
        for ($i = 0; $i < $count; $i++) {
            $family = Family::factory()->create();
            $this->makeUser(UserRole::Admin, [
                'date_of_birth' => '2000-12-04',
                'family_id' => $family->id,
                'family_role' => FamilyRole::Father,
            ])->groups()->attach($group);
            $this->makeUser(attributes: ['family_id' => $family->id, 'family_role' => FamilyRole::Child]);
        }
    }

    public function test_admin_list_pages_do_not_query_per_row(): void
    {
        Carbon::setTestNow('2026-12-04 10:00:00');
        $this->actingAsRole(UserRole::SuperAdmin);
        $group = Group::factory()->create();
        BirthdayTemplate::factory()->count(3)->create();

        $pages = [
            route('admin.birthdays.index'),
            route('admin.birthdays.index', ['date' => '2026-12-01', 'to' => '2026-12-10']),
            route('admin.users.index'),
            route('admin.admins.index'),
        ];

        $this->addBirthdayUsers(2, $group);
        // Warm up once so one-off lookups (permission cache) don't skew the first count.
        foreach ($pages as $url) {
            $this->get($url)->assertOk();
        }
        $few = array_map(fn ($url) => $this->queriesDuring(fn () => $this->get($url)->assertOk()), $pages);

        $this->addBirthdayUsers(6, $group);
        $many = array_map(fn ($url) => $this->queriesDuring(fn () => $this->get($url)->assertOk()), $pages);

        $this->assertSame($few, $many);
    }

    public function test_updating_a_user_does_not_reload_unused_relations(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);
        $user = $this->makeUser();
        $update = fn (string $name) => $this->put(route('admin.users.update', $user), [
            'name' => $name, 'email' => $user->email, 'role' => 'user', 'stage_id' => $user->stage_id,
        ])->assertRedirect();
        // Warm up once so one-off lookups (permission cache, column listing) don't count.
        $update('Warm');

        $queries = $this->queriesDuring(fn () => $update('Renamed'));

        $this->assertLessThanOrEqual(10, $queries);
    }

    public function test_external_sync_does_not_query_per_group(): void
    {
        Notification::fake();
        $client = $this->thirdPartyClient('Partner');
        ExternalSyncClient::setAllowed($client->getKey(), true);
        $sync = fn (string $code, array $groups) => $this->postJson('/api/external/users/sync', [
            'client_id' => $client->getKey(), 'client_secret' => $client->plainSecret,
            'membership_code' => $code, 'name' => 'Member', 'stage' => 'S1', 'groups' => $groups,
        ])->assertSuccessful();
        // Warm up once so one-off lookups (column listing, stage creation) don't count.
        $sync('WARM', ['w']);
        Group::factory()->create(['name' => 'existing']);

        $few = $this->queriesDuring(fn () => $sync('A-1', ['existing', 'new-1']));
        $many = $this->queriesDuring(fn () => $sync('A-2', ['existing', 'new-2', 'existing-2', 'x', 'y', 'z']));

        // Only the creation of each missing group may add queries; lookups and memberships are batched.
        $this->assertSame($few + 4, $many);
    }

    public function test_client_password_reset_looks_up_only_the_email(): void
    {
        $client = $this->thirdPartyClient('Partner');
        $forgot = fn (string $email) => $this->postJson('/api/password/forgot', [
            'client_id' => $client->getKey(), 'client_secret' => $client->plainSecret, 'email' => $email,
        ])->assertOk();
        // Warm up with another user: a repeat for the same address would hit the reset throttle.
        $forgot($this->makeUser()->email);
        $email = $this->makeUser()->email;

        $queries = $this->queriesDuring(fn () => $forgot($email));

        $this->assertLessThanOrEqual(6, $queries);
    }
}
