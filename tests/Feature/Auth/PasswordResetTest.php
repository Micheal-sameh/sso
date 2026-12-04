<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use App\Notifications\ResetPasswordNotification;
use App\Services\PasswordResetService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Inertia\Testing\AssertableInertia;
use Tests\MysqlFeatureTestCase;

/**
 * Both reset flows: the emailed token (password.*) and the admin-issued
 * one-time link (password.reset.link*).
 */
class PasswordResetTest extends MysqlFeatureTestCase
{
    private const NEW_PASSWORD = 'a-brand-new-password';

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
    }

    public function test_guest_sees_the_forgot_password_page(): void
    {
        $this->get(route('password.request'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Auth/ForgotPassword'));
    }

    public function test_signed_in_user_cannot_use_the_guest_reset_pages(): void
    {
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('password.request'))->assertRedirect();
        $this->post(route('password.email'), ['email' => 'a@example.com'])->assertRedirect();

        Notification::assertNothingSent();
    }

    public function test_forgot_password_requires_a_valid_email(): void
    {
        $this->post(route('password.email'), [])->assertSessionHasErrors('email');
        $this->post(route('password.email'), ['email' => 'not-an-email'])->assertSessionHasErrors('email');
    }

    public function test_forgot_password_emails_a_reset_link_to_a_known_address(): void
    {
        $user = $this->makeUser();

        $this->post(route('password.email'), ['email' => $user->email])
            ->assertRedirect(route('password.request'));

        Notification::assertSentTo($user, ResetPasswordNotification::class);
    }

    public function test_forgot_password_answers_the_same_for_an_unknown_address(): void
    {
        $this->post(route('password.email'), ['email' => 'nobody@example.com'])
            ->assertRedirect(route('password.request'))
            ->assertSessionHas('flash.type', 'success');

        Notification::assertNothingSent();
    }

    public function test_reset_page_receives_the_token_and_email(): void
    {
        $this->get(route('password.reset', ['token' => 'abc', 'email' => 'a@example.com']))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Auth/ResetPassword')
                ->where('token', 'abc')
                ->where('email', 'a@example.com'));
    }

    public function test_reset_rejects_invalid_input(): void
    {
        $this->post(route('password.update'), [])
            ->assertSessionHasErrors(['token', 'email', 'password', 'cf-turnstile-response']);

        $this->post(route('password.update'), [
            'token' => 't',
            'email' => 'x@example.com',
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => 'different',
            'cf-turnstile-response' => 't',
        ])->assertSessionHasErrors('password');
    }

    public function test_reset_with_a_bad_token_leaves_the_password_alone(): void
    {
        $user = $this->makeUser();

        $this->from(route('password.reset', 'bad'))
            ->post(route('password.update'), [
                'token' => 'bad',
                'email' => $user->email,
                'password' => self::NEW_PASSWORD,
                'password_confirmation' => self::NEW_PASSWORD,
                'cf-turnstile-response' => 't',
            ])
            ->assertSessionHas('flash.type', 'error');

        $this->assertTrue(Hash::check(self::PASSWORD, $user->fresh()->password));
    }

    public function test_reset_with_a_valid_token_changes_the_password(): void
    {
        $user = $this->makeUser();
        $token = Password::createToken($user);

        $this->post(route('password.update'), [
            'token' => $token,
            'email' => $user->email,
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
            'cf-turnstile-response' => 't',
        ])->assertRedirect(route('login'));

        $this->assertTrue(Hash::check(self::NEW_PASSWORD, $user->fresh()->password));
    }

    public function test_reset_link_page_reports_an_unknown_token_as_invalid(): void
    {
        $this->get(route('password.reset.link', 'nope'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Auth/ResetPasswordLink')
                ->where('status', 'invalid'));

        $this->post(route('password.reset.link.update', 'nope'), [
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ])->assertInertia(fn (AssertableInertia $page) => $page->where('status', 'invalid'));
    }

    public function test_reset_link_sets_a_new_password_once(): void
    {
        $user = $this->makeUser();
        $link = app(PasswordResetService::class)->generateResetLink($user);
        $token = basename(parse_url($link, PHP_URL_PATH));

        $this->get(route('password.reset.link', $token))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('status', 'form'));

        $this->post(route('password.reset.link.update', $token), ['password' => 'short'])
            ->assertSessionHasErrors('password');

        $this->post(route('password.reset.link.update', $token), [
            'password' => self::NEW_PASSWORD,
            'password_confirmation' => self::NEW_PASSWORD,
        ])->assertInertia(fn (AssertableInertia $page) => $page->where('status', 'success'));

        $this->assertTrue(Hash::check(self::NEW_PASSWORD, $user->fresh()->password));

        $this->get(route('password.reset.link', $token))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('status', 'invalid'));
    }
}
