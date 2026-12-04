<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\BirthdayTemplate;
use App\Models\Group;
use App\Models\Stage;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

/**
 * The birthdays list and the wish templates it renders messages from.
 */
class BirthdayTest extends MysqlFeatureTestCase
{
    private function validTemplate(array $overrides = []): array
    {
        return [
            'name' => 'Default',
            'message' => 'Happy birthday {first_name}!',
            'stage_id' => null,
            'group_id' => null,
            'gender' => null,
            'priority' => 10,
            'is_active' => true,
            ...$overrides,
        ];
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get(route('admin.birthdays.index'))->assertRedirect(route('login'));
        $this->get(route('admin.birthday-templates.index'))->assertRedirect(route('login'));
        $this->post(route('admin.birthday-templates.store'), $this->validTemplate())->assertRedirect(route('login'));

        $this->assertSame(0, BirthdayTemplate::count());
    }

    public function test_plain_user_is_signed_out_of_the_admin_panel(): void
    {
        $this->actingAsRole(UserRole::User);

        $this->get(route('admin.birthdays.index'))->assertRedirect(route('login'));

        $this->assertGuest();
    }

    public function test_birthdays_page_lists_todays_birthdays_with_a_rendered_wish(): void
    {
        Carbon::setTestNow('2026-12-04 10:00:00');
        $celebrant = $this->makeUser(attributes: ['name' => 'Mina Fady', 'date_of_birth' => '2000-12-04']);
        $this->makeUser(attributes: ['date_of_birth' => '2000-06-01']);
        BirthdayTemplate::factory()->create(['message' => 'Happy {age}th, {first_name}!']);
        $this->actingAsRole(UserRole::Secretary);

        $this->get(route('admin.birthdays.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Birthdays/Index')
                ->where('date', '2026-12-04')
                ->has('users', 1)
                ->where('users.0.id', $celebrant->id)
                ->where('users.0.wish_message', 'Happy 26th, Mina!'));
    }

    public function test_birthdays_page_ignores_an_invalid_date(): void
    {
        Carbon::setTestNow('2026-12-04 10:00:00');
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('admin.birthdays.index', ['date' => '2026-02-31', 'to' => 'nonsense']))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('date', '2026-12-04')
                ->where('to', null));
    }

    public function test_admin_can_list_templates(): void
    {
        $template = BirthdayTemplate::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('admin.birthday-templates.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/BirthdayTemplates/Index')
                ->where('templates.0.id', $template->id));
    }

    public function test_admin_can_create_a_targeted_template(): void
    {
        $stage = Stage::factory()->create();
        $group = Group::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.birthday-templates.store'), $this->validTemplate([
            'stage_id' => $stage->id,
            'group_id' => $group->id,
            'gender' => 'female',
        ]))->assertRedirect(route('admin.birthday-templates.index'));

        $this->assertDatabaseHas('birthday_templates', [
            'name' => 'Default',
            'stage_id' => $stage->id,
            'group_id' => $group->id,
            'gender' => 'female',
        ]);
    }

    public function test_store_rejects_invalid_template(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.birthday-templates.store'), [])
            ->assertSessionHasErrors(['name', 'message', 'priority', 'is_active']);

        $this->post(route('admin.birthday-templates.store'), $this->validTemplate([
            'stage_id' => 999999,
            'group_id' => 999999,
            'gender' => 'other',
            'priority' => 1001,
            'message' => str_repeat('a', 2001),
        ]))->assertSessionHasErrors(['stage_id', 'group_id', 'gender', 'priority', 'message']);

        $this->assertSame(0, BirthdayTemplate::count());
    }

    public function test_admin_can_update_and_delete_a_template(): void
    {
        $template = BirthdayTemplate::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.birthday-templates.update', $template), $this->validTemplate(['name' => 'Renamed', 'is_active' => false]))
            ->assertRedirect(route('admin.birthday-templates.index'));

        $template->refresh();
        $this->assertSame('Renamed', $template->name);
        $this->assertFalse($template->is_active);

        $this->delete(route('admin.birthday-templates.destroy', $template))
            ->assertRedirect(route('admin.birthday-templates.index'));

        $this->assertModelMissing($template);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }
}
