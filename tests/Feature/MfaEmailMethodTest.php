<?php

namespace Tests\Feature;

use App\Enums\MfaMethod;
use App\Enums\UserRole;
use App\Models\User;
use App\Notifications\MfaCodeNotification;
use App\Services\MfaService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Notification;
use Tests\MysqlFeatureTestCase;

/** An admin can make a user's second factor an emailed code instead of an authenticator app. */
class MfaEmailMethodTest extends MysqlFeatureTestCase
{
    private function emailUser(array $attributes = []): User
    {
        $user = $this->makeUser(UserRole::User, ['email_verified_at' => now(), ...$attributes]);
        $user->forceFill(['mfa_method' => MfaMethod::Email])->save();

        return $user->fresh();
    }

    private function login(User $user): void
    {
        $this->post('/login', ['membership_code' => $user->membership_code, 'password' => self::PASSWORD, 'cf-turnstile-response' => 'test'])
            ->assertRedirect(route('mfa.show'));
    }

    /** The plain code mailed to the user (the notification carries it privately). */
    private function mailedCode(User $user): string
    {
        $code = null;
        Notification::assertSentTo($user, MfaCodeNotification::class, function (MfaCodeNotification $n) use (&$code) {
            $code = (fn () => $this->code)->call($n);

            return true;
        });

        return $code;
    }

    public function test_an_admin_can_choose_the_method_and_clear_it(): void
    {
        $user = $this->makeUser(UserRole::User, ['email_verified_at' => now()]);
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->put(route('admin.users.mfa.method', $user), ['method' => 'email'])->assertSessionHas('flash.type', 'success');
        $this->assertSame(MfaMethod::Email, $user->fresh()->mfa_method);
        $this->assertTrue($user->fresh()->usesEmailMfa());

        $this->put(route('admin.users.mfa.method', $user), ['method' => 'authenticator']);
        $this->assertFalse($user->fresh()->usesEmailMfa());

        $this->put(route('admin.users.mfa.method', $user), ['method' => null]);
        $this->assertNull($user->fresh()->mfa_method);
    }

    public function test_email_cannot_be_chosen_for_an_unverified_address(): void
    {
        $user = $this->makeUser(UserRole::User, ['email_verified_at' => null]);
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->put(route('admin.users.mfa.method', $user), ['method' => 'email'])->assertSessionHas('flash.type', 'error');

        $this->assertNull($user->fresh()->mfa_method);
    }

    public function test_an_unknown_method_is_rejected_and_a_plain_user_cannot_set_it(): void
    {
        $user = $this->makeUser(UserRole::User, ['email_verified_at' => now()]);
        $this->actingAsRole(UserRole::SuperAdmin);
        $this->put(route('admin.users.mfa.method', $user), ['method' => 'sms'])->assertSessionHasErrors('method');

        $this->actingAsRole(UserRole::User);
        $this->put(route('admin.users.mfa.method', $user), ['method' => 'email']);
        $this->assertNull($user->fresh()->mfa_method);
    }

    public function test_signing_in_mails_a_code_that_completes_the_login_once(): void
    {
        Notification::fake();
        $user = $this->emailUser();

        $this->login($user);
        $code = $this->mailedCode($user);

        $this->post(route('mfa.verify'), ['code' => '000000'])->assertSessionHas('flash.type', 'error');
        $this->assertGuest();

        $this->post(route('mfa.verify'), ['code' => $code])->assertRedirect();
        $this->assertAuthenticatedAs($user);
    }

    public function test_a_used_code_cannot_be_replayed(): void
    {
        Notification::fake();
        $user = $this->emailUser();
        $service = app(MfaService::class);

        $service->sendEmailCode($user);
        $code = $this->mailedCode($user);

        $this->assertTrue($service->verifyEmailCode($user, $code));
        $this->assertFalse($service->verifyEmailCode($user, $code));
    }

    public function test_an_authenticator_code_does_not_pass_for_an_email_account(): void
    {
        Notification::fake();
        $user = $this->emailUser();
        $this->enrolMfa($user);

        $this->login($user);

        // Recovery codes belong to the authenticator method only.
        $user->mfa()->update(['recovery_codes' => ['ABCD-1234']]);
        $recovery = 'ABCD-1234';
        $this->post(route('mfa.verify'), ['code' => $recovery])->assertSessionHas('flash.type', 'error');
        $this->assertGuest();
    }

    public function test_the_challenge_page_reports_the_method(): void
    {
        Notification::fake();
        $user = $this->emailUser();
        $this->login($user);

        $this->get(route('mfa.show'))->assertInertia(fn ($page) => $page
            ->component('Auth/Mfa')
            ->where('method', 'email')
            ->where('emailHint', fn ($hint) => str_contains($hint, '***@') && ! str_contains($hint, $user->email)));
    }

    public function test_a_new_code_can_be_requested_but_not_in_a_flood(): void
    {
        Notification::fake();
        $user = $this->emailUser();
        $this->login($user);

        $this->post(route('mfa.resend'))->assertSessionHas('flash.type', 'error');
        Notification::assertSentToTimes($user, MfaCodeNotification::class, 1);

        Cache::forget('mfa:email:cooldown:'.$user->id);
        $this->post(route('mfa.resend'))->assertSessionHas('flash.type', 'success');
        Notification::assertSentToTimes($user, MfaCodeNotification::class, 2);
    }

    public function test_an_unverified_address_falls_back_to_the_authenticator_app(): void
    {
        $user = $this->emailUser(['email_verified_at' => null]);

        $this->assertSame(MfaMethod::Authenticator, $user->mfaMethod());
        $this->assertFalse($user->usesEmailMfa());
    }

    public function test_an_email_account_needs_no_app_to_use_the_site(): void
    {
        $user = $this->emailUser();
        $this->actingAs($user);

        $this->get(route('welcome'))->assertOk();
        $this->post(route('account.mfa.enable'))->assertForbidden();
    }

    public function test_the_api_mails_a_code_and_accepts_it(): void
    {
        Notification::fake();
        $this->firstPartyClient();
        $user = $this->emailUser();

        $token = $this->postJson('/api/auth/login', ['membership_code' => $user->membership_code, 'password' => self::PASSWORD])
            ->assertOk()
            ->assertJsonPath('mfa_required', true)
            ->assertJsonPath('mfa_method', 'email')
            ->json('mfa_token');

        $this->postJson('/api/auth/mfa/verify', ['mfa_token' => $token, 'code' => '000000'])->assertUnprocessable();
        $this->postJson('/api/auth/mfa/verify', ['mfa_token' => $token, 'code' => $this->mailedCode($user)])
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    public function test_the_admin_user_page_shows_the_choice(): void
    {
        $user = $this->emailUser();
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->get(route('admin.users.show', $user))->assertInertia(fn ($page) => $page
            ->where('viewedUser.mfa_method', 'email')
            ->where('viewedUser.mfa_method_active', 'email')
            ->where('viewedUser.mfa_enabled', true));
    }
}
