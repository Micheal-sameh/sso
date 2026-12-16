<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Http\Middleware\EnsureRecentAuthentication;
use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Listeners\AuditPasskeyActivity;
use App\Models\AuditLog;
use App\Models\Stage;
use App\Models\User;
use App\Services\CredentialRevocationService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Laravel\Passkeys\Passkey;
use Tests\TestCase;

/**
 * Adding a passkey needs a recent sign-in or the password; account recovery
 * removes passkeys; removing a passkey ends the sessions it created; and
 * everything is audited. Also: rename, the per-user prompt snooze, and the
 * admin's view of a user's passkeys.
 */
class PasskeyStepUpAndRecoveryTest extends TestCase
{
    use RefreshDatabase;

    // Migrations use MySQL-only SQL: run against a throwaway MySQL database,
    // e.g. DB_CONNECTION=mysql DB_DATABASE=sso_test php artisan test.
    protected function setUp(): void
    {
        if (getenv('DB_CONNECTION') !== 'mysql') {
            $this->markTestSkipped('Requires a throwaway MySQL database.');
        }

        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
        $this->withoutVite();
        config([
            'mfa.required' => false,
            'inertia.pages.paths' => [resource_path('ts/pages')],
        ]);
    }

    private function makeUser(UserRole $role = UserRole::User, array $attributes = []): User
    {
        $stage = Stage::first() ?? Stage::create(['name' => 'Adult', 'code' => 'adult']);
        $user = User::factory()->create(['stage_id' => $stage->id, 'role' => $role, 'password' => 'correct-horse-battery'] + $attributes);

        if ($role !== UserRole::User) {
            $user->assignRole($role->value);
        }

        return $user->fresh();
    }

    private function passkeyFor(User $user, string $name = 'My iPhone'): Passkey
    {
        return Passkey::forceCreate([
            'user_id' => $user->id,
            'name' => $name,
            'credential_id' => bin2hex(random_bytes(16)),
            'credential' => ['type' => 'public-key'],
        ]);
    }

    private function signedInAgo(int $seconds): array
    {
        return [EnsureSessionIsCurrent::SIGNED_IN_AT => microtime(true) - $seconds];
    }

    // ---- step-up before adding a passkey -------------------------------------------------

    public function test_a_recent_sign_in_may_add_a_passkey(): void
    {
        $this->actingAs($this->makeUser())
            ->withSession($this->signedInAgo(60))
            ->getJson('/user/passkeys/options')
            ->assertOk();
    }

    public function test_an_old_session_must_confirm_the_password_first(): void
    {
        $this->actingAs($this->makeUser())
            ->withSession($this->signedInAgo(EnsureRecentAuthentication::WINDOW_SECONDS + 60))
            ->getJson('/user/passkeys/options')
            ->assertStatus(423)
            ->assertJson(['requires_password' => true]);
    }

    public function test_confirming_the_password_unlocks_adding_a_passkey(): void
    {
        $user = $this->makeUser();

        $this->actingAs($user)->withSession($this->signedInAgo(3600));

        $this->postJson('/account/passkeys/confirm-password', ['password' => 'correct-horse-battery'])
            ->assertOk()
            ->assertSessionHas(EnsureRecentAuthentication::CONFIRMED_AT);

        $this->getJson('/user/passkeys/options')->assertOk();
    }

    public function test_a_wrong_password_does_not_unlock_it(): void
    {
        $this->actingAs($this->makeUser())->withSession($this->signedInAgo(3600));

        $this->postJson('/account/passkeys/confirm-password', ['password' => 'wrong'])
            ->assertUnprocessable()
            ->assertSessionMissing(EnsureRecentAuthentication::CONFIRMED_AT);

        $this->getJson('/user/passkeys/options')->assertStatus(423);
    }

    public function test_removing_a_passkey_is_never_gated(): void
    {
        $user = $this->makeUser();
        $passkey = $this->passkeyFor($user);

        $this->actingAs($user)
            ->withSession($this->signedInAgo(3600))
            ->delete("/user/passkeys/{$passkey->id}")
            ->assertRedirect();

        $this->assertDatabaseMissing('passkeys', ['id' => $passkey->id]);
    }

    // ---- recovery removes passkeys -------------------------------------------------------

    public function test_account_recovery_removes_the_users_passkeys(): void
    {
        $user = $this->makeUser();
        $this->passkeyFor($user, 'Planted by an attacker');
        $other = $this->passkeyFor($this->makeUser());

        app(CredentialRevocationService::class)->revokeAll($user, removePasskeys: true);

        $this->assertSame(0, $user->passkeys()->count());
        $this->assertDatabaseHas('passkeys', ['id' => $other->id]);
    }

    public function test_an_ordinary_password_change_keeps_the_passkeys(): void
    {
        $user = $this->makeUser();
        $this->passkeyFor($user);

        app(CredentialRevocationService::class)->revokeAll($user);

        $this->assertSame(1, $user->passkeys()->count());
    }

    public function test_an_admin_mfa_reset_removes_the_passkeys_too(): void
    {
        $user = $this->makeUser();
        $this->passkeyFor($user);

        $this->actingAs($this->makeUser(UserRole::SuperAdmin))
            ->post(route('admin.users.mfa.reset', $user))
            ->assertRedirect();

        $this->assertSame(0, $user->passkeys()->count());
    }

    public function test_deleting_a_passkey_ends_the_session_it_created(): void
    {
        $user = $this->makeUser();
        $passkey = $this->passkeyFor($user);

        $this->actingAs($user)->withSession([AuditPasskeyActivity::SESSION_KEY => $passkey->id]);
        $this->get(route('welcome'))->assertOk();

        $passkey->delete();

        $this->get(route('welcome'))->assertRedirect(route('login'));
        $this->assertGuest();
    }

    // ---- audit trail ---------------------------------------------------------------------

    public function test_passkey_removal_is_audited(): void
    {
        $user = $this->makeUser();
        $passkey = $this->passkeyFor($user, 'My iPhone');

        $this->actingAs($user)->delete("/user/passkeys/{$passkey->id}");

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'passkey_deleted',
            'user_id' => $user->id,
            'model_id' => $passkey->id,
        ]);
        $this->assertSame('My iPhone', AuditLog::where('action', 'passkey_deleted')->first()->new_values['name']);
    }

    public function test_an_admin_removing_someones_passkey_is_audited_against_the_admin(): void
    {
        $admin = $this->makeUser(UserRole::SuperAdmin);
        $user = $this->makeUser();
        $passkey = $this->passkeyFor($user);

        $this->actingAs($admin)->delete(route('admin.users.passkeys.remove', [$user, $passkey]))->assertRedirect();

        $this->assertDatabaseMissing('passkeys', ['id' => $passkey->id]);
        $log = AuditLog::where('action', 'passkey_deleted')->firstOrFail();
        $this->assertSame($admin->id, $log->user_id);
        $this->assertSame($user->id, $log->new_values['user_id']);
    }

    // ---- admin view ----------------------------------------------------------------------

    public function test_the_admin_user_page_lists_the_users_passkeys(): void
    {
        $user = $this->makeUser();
        $this->passkeyFor($user, 'Lost iPhone');

        $this->actingAs($this->makeUser(UserRole::SuperAdmin))
            ->get(route('admin.users.show', $user))
            ->assertInertia(fn (AssertableInertia $page) => $page->has('passkeys', 1)->where('passkeys.0.name', 'Lost iPhone'));
    }

    public function test_an_admin_cannot_remove_another_users_passkey_through_this_user(): void
    {
        $user = $this->makeUser();
        $someoneElses = $this->passkeyFor($this->makeUser());

        $this->actingAs($this->makeUser(UserRole::SuperAdmin))
            ->delete(route('admin.users.passkeys.remove', [$user, $someoneElses]))
            ->assertNotFound();

        $this->assertDatabaseHas('passkeys', ['id' => $someoneElses->id]);
    }

    public function test_plain_users_cannot_reach_the_admin_passkey_removal(): void
    {
        $user = $this->makeUser();
        $passkey = $this->passkeyFor($user);

        // Plain accounts have no dashboard: the dashboard middleware signs them out.
        $this->actingAs($user)->delete(route('admin.users.passkeys.remove', [$user, $passkey]))->assertRedirect(route('login'));

        $this->assertDatabaseHas('passkeys', ['id' => $passkey->id]);
    }

    // ---- rename --------------------------------------------------------------------------

    public function test_a_user_can_rename_their_passkey(): void
    {
        $user = $this->makeUser();
        $passkey = $this->passkeyFor($user);

        $this->actingAs($user)->patchJson("/account/passkeys/{$passkey->id}", ['name' => 'Mum\'s phone'])
            ->assertOk()
            ->assertJson(['name' => 'Mum\'s phone']);

        $this->assertSame('Mum\'s phone', $passkey->fresh()->name);
    }

    public function test_a_user_cannot_rename_someone_elses_passkey(): void
    {
        $passkey = $this->passkeyFor($this->makeUser(), 'Original');

        $this->actingAs($this->makeUser())->patchJson("/account/passkeys/{$passkey->id}", ['name' => 'Hijacked'])->assertForbidden();

        $this->assertSame('Original', $passkey->fresh()->name);
    }

    public function test_a_passkey_name_is_required(): void
    {
        $user = $this->makeUser();
        $passkey = $this->passkeyFor($user);

        $this->actingAs($user)->patchJson("/account/passkeys/{$passkey->id}", ['name' => ''])->assertUnprocessable();
    }

    // ---- prompt snooze (per user, across all their apps) -----------------------------------

    public function test_not_now_silences_the_prompt_for_that_user_on_every_device(): void
    {
        $user = $this->makeUser();

        $this->actingAs($user)->postJson('/account/passkeys/prompt/dismiss', ['forever' => false])->assertOk();

        $this->actingAs($user)->get(route('account.mfa'))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('passkey_prompt', false));
    }

    public function test_dont_ask_again_is_remembered(): void
    {
        $user = $this->makeUser();

        $this->actingAs($user)->postJson('/account/passkeys/prompt/dismiss', ['forever' => true])->assertOk();

        $this->assertSame('never', cache('passkey-prompt-snoozed:'.$user->id));
    }

    public function test_dismissing_for_one_user_does_not_silence_another(): void
    {
        $this->actingAs($this->makeUser())->postJson('/account/passkeys/prompt/dismiss')->assertOk();

        $this->actingAs($this->makeUser())->get(route('account.mfa'))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('passkey_prompt', true));
    }
}
