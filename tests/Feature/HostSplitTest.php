<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * auth.* is for OAuth sign-in only (anything else goes to accounts.*);
 * accounts.* is the dashboard.
 */
class HostSplitTest extends TestCase
{
    private const AUTH = 'auth.example.test';

    private const ACCOUNTS = 'accounts.example.test';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        config([
            'app.auth_host' => self::AUTH,
            'app.accounts_host' => self::ACCOUNTS,
            'inertia.pages.paths' => [resource_path('ts/pages')],
        ]);
    }

    private function on(string $host, string $path = '/')
    {
        return $this->get("http://{$host}{$path}");
    }

    private function fromOAuth(): static
    {
        return $this->withSession(['url.intended' => 'http://'.self::AUTH.'/oauth/authorize?client_id=1']);
    }

    public function test_auth_host_sends_direct_visits_to_the_accounts_host(): void
    {
        $this->on(self::AUTH, '/')->assertRedirect('http://'.self::ACCOUNTS.'/');
        $this->on(self::AUTH, '/about')->assertRedirect('http://'.self::ACCOUNTS.'/about');
        $this->on(self::AUTH, '/login')->assertRedirect('http://'.self::ACCOUNTS.'/login');
    }

    public function test_auth_host_sends_dashboard_urls_to_the_accounts_host(): void
    {
        foreach (['/account', '/account/my-apps', '/admin/users?page=2'] as $path) {
            $this->on(self::AUTH, $path)->assertRedirect('http://'.self::ACCOUNTS.$path);
        }
    }

    public function test_auth_host_does_not_redirect_non_get_requests(): void
    {
        $this->post('http://'.self::AUTH.'/login', [])->assertNotFound();
    }

    public function test_auth_host_login_is_shown_when_sent_from_an_app(): void
    {
        $this->fromOAuth()->on(self::AUTH, '/login')->assertOk();
    }

    public function test_auth_host_login_is_hidden_when_intended_url_is_not_oauth(): void
    {
        $this->withSession(['url.intended' => 'http://'.self::AUTH.'/admin/users'])
            ->on(self::AUTH, '/login')
            ->assertRedirect('http://'.self::ACCOUNTS.'/login');

        // A lookalike path must not count either.
        $this->withSession(['url.intended' => 'http://'.self::AUTH.'/account?x=/oauth/authorize'])
            ->on(self::AUTH, '/login')
            ->assertRedirect('http://'.self::ACCOUNTS.'/login');
    }

    public function test_auth_host_mfa_page_only_during_a_started_login(): void
    {
        $this->on(self::AUTH, '/mfa')->assertRedirect('http://'.self::ACCOUNTS.'/mfa');
        $this->withSession(['mfa_pending' => true])->on(self::AUTH, '/mfa')->assertOk();
    }

    public function test_auth_host_keeps_the_oauth_endpoints_reachable(): void
    {
        // Not 404: the guest is bounced to login by the OAuth controller / auth middleware.
        $this->assertNotSame(404, $this->on(self::AUTH, '/oauth/authorize')->getStatusCode());
        $this->assertNotSame(404, $this->on(self::AUTH, '/forgot-password')->getStatusCode());
        $this->assertNotSame(404, $this->on(self::AUTH, '/up')->getStatusCode());
    }

    public function test_accounts_host_serves_the_dashboard_login_but_not_the_consent_screen(): void
    {
        $this->on(self::ACCOUNTS, '/login')->assertOk();
        $this->on(self::ACCOUNTS, '/oauth/authorize')->assertNotFound();
    }

    public function test_passkey_sign_in_is_available_on_the_auth_host_when_sent_from_an_app(): void
    {
        $this->fromOAuth()->getJson('http://'.self::AUTH.'/passkeys/login/options')
            ->assertOk()
            ->assertJsonStructure(['options' => ['challenge']]);
    }

    public function test_passkey_sign_in_is_not_offered_on_the_auth_host_when_opened_directly(): void
    {
        $this->on(self::AUTH, '/passkeys/login/options')
            ->assertRedirect('http://'.self::ACCOUNTS.'/passkeys/login/options');
    }

    public function test_passkey_sign_in_is_available_on_the_accounts_host(): void
    {
        $this->getJson('http://'.self::ACCOUNTS.'/passkeys/login/options')->assertOk();
    }

    public function test_the_mfa_and_passkey_setup_pages_stay_on_the_auth_host_during_an_app_sign_in(): void
    {
        // A signed-out visitor is bounced to the login page on the same host,
        // not off to the accounts host, so a plain user can enrol mid-flow.
        $this->fromOAuth()->on(self::AUTH, '/account/mfa')->assertRedirect('http://'.self::AUTH.'/login');
    }

    public function test_the_passkey_setup_endpoints_answer_on_the_auth_host_for_the_consent_screen_prompt(): void
    {
        // Signed-out callers get a JSON 401 from the endpoint itself rather than
        // being redirected away, so the prompt on the consent screen can use them.
        $this->getJson('http://'.self::AUTH.'/user/passkeys/options')->assertUnauthorized();
    }

    public function test_the_mfa_page_opened_directly_on_the_auth_host_goes_to_the_accounts_host(): void
    {
        $this->on(self::AUTH, '/account/mfa')->assertRedirect('http://'.self::ACCOUNTS.'/account/mfa');
    }

    public function test_the_auth_host_does_not_offer_to_install_the_app(): void
    {
        // Launching an app installed from here would redirect off its own origin.
        $this->fromOAuth()->on(self::AUTH, '/login')
            ->assertOk()
            ->assertDontSee('rel="manifest"', false)
            ->assertDontSee('apple-mobile-web-app-capable', false)
            ->assertDontSee('apple-touch-startup-image', false);
    }

    public function test_the_accounts_host_offers_the_installable_app(): void
    {
        $this->on(self::ACCOUNTS, '/login')
            ->assertOk()
            ->assertSee('rel="manifest"', false)
            ->assertSee('apple-mobile-web-app-capable', false)
            ->assertSee('apple-touch-startup-image', false);
    }

    public function test_split_is_off_when_hosts_are_not_configured(): void
    {
        config(['app.auth_host' => null, 'app.accounts_host' => null]);

        $this->on(self::AUTH, '/login')->assertOk();
        $this->assertNotSame(404, $this->on(self::ACCOUNTS, '/oauth/authorize')->getStatusCode());
    }

    public function test_other_hosts_are_unaffected(): void
    {
        $this->on('localhost', '/login')->assertOk();
    }
}
