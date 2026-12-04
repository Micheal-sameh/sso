<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\Stage;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

class StageManagementTest extends MysqlFeatureTestCase
{
    public function test_guest_is_redirected_to_login(): void
    {
        $this->get(route('admin.stages.index'))->assertRedirect(route('login'));
        $this->post(route('admin.stages.store'), ['name' => 'Youth', 'code' => 'youth'])->assertRedirect(route('login'));

        $this->assertDatabaseMissing('stages', ['code' => 'youth']);
    }

    public function test_plain_user_is_signed_out_of_the_admin_panel(): void
    {
        $this->actingAsRole(UserRole::User);

        $this->get(route('admin.stages.index'))->assertRedirect(route('login'));

        $this->assertGuest();
    }

    public function test_admin_can_list_stages(): void
    {
        $stage = Stage::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('admin.stages.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Stages/Index')
                ->where('stages', fn ($stages) => collect($stages)->contains('id', $stage->id)));
    }

    public function test_admin_can_create_a_stage_with_a_lowercased_code(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->post(route('admin.stages.store'), ['name' => 'Youth', 'code' => 'YOUTH'])
            ->assertRedirect(route('admin.stages.index'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertDatabaseHas('stages', ['name' => 'Youth', 'code' => 'youth']);
    }

    public function test_store_rejects_missing_and_duplicate_fields(): void
    {
        $existing = Stage::factory()->create(['code' => 'taken']);
        $this->actingAsRole(UserRole::Admin);
        $before = Stage::count();

        $this->post(route('admin.stages.store'), [])->assertSessionHasErrors(['name', 'code']);
        $this->post(route('admin.stages.store'), ['name' => 'Dup', 'code' => $existing->code])->assertSessionHasErrors('code');
        $this->post(route('admin.stages.store'), ['name' => 'Bad', 'code' => 'has spaces'])->assertSessionHasErrors('code');

        $this->assertSame($before, Stage::count());
    }

    public function test_admin_can_update_a_stage_keeping_its_own_code(): void
    {
        $stage = Stage::factory()->create(['code' => 'kids']);
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.stages.update', $stage), ['name' => 'Children', 'code' => 'kids'])
            ->assertRedirect(route('admin.stages.index'));

        $this->assertSame('Children', $stage->fresh()->name);
    }

    public function test_update_rejects_another_stages_code(): void
    {
        $stage = Stage::factory()->create();
        $other = Stage::factory()->create();
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.stages.update', $stage), ['name' => 'X', 'code' => $other->code])
            ->assertSessionHasErrors('code');
    }

    public function test_admin_can_delete_an_unused_stage(): void
    {
        $this->actingAsRole(UserRole::Admin);
        $stage = Stage::factory()->create();

        $this->from(route('admin.stages.index'))
            ->delete(route('admin.stages.destroy', $stage))
            ->assertRedirect(route('admin.stages.index'))
            ->assertSessionHas('flash.type', 'success');

        $this->assertModelMissing($stage);
    }

    public function test_stage_with_users_cannot_be_deleted(): void
    {
        $admin = $this->actingAsRole(UserRole::Admin);
        $stage = $admin->stage;

        $this->from(route('admin.stages.index'))
            ->delete(route('admin.stages.destroy', $stage))
            ->assertRedirect(route('admin.stages.index'))
            ->assertSessionHas('flash.type', 'error');

        $this->assertModelExists($stage);
    }

    public function test_unknown_stage_returns_404(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->put(route('admin.stages.update', 999999), ['name' => 'X', 'code' => 'x'])->assertNotFound();
    }
}
