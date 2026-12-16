<?php

namespace Tests\WordPress;

use Avarewase_SSO_OAuth;
use WpDie;
use WpRedirect;
use WpStub;

class OAuthTest extends PluginTestCase
{
    private const COOKIE = 'avarewase_sso_state';

    protected function setUp(): void
    {
        parent::setUp();

        // setcookie() cannot send headers from the CLI; the plugin's cookie writes are not under test here.
        set_error_handler(fn (int $no, string $str) => str_contains($str, 'headers already sent') || str_contains($str, 'Cannot modify header'));
    }

    protected function tearDown(): void
    {
        restore_error_handler();
        parent::tearDown();
    }

    /** Runs the plugin's login action and returns the redirect URL it ended on. */
    private function run_action(array $get): string
    {
        $_GET = $get;
        try {
            Avarewase_SSO_OAuth::handle_login_actions();
        } catch (WpRedirect $r) {
            return $r->getMessage();
        }
        $this->fail('Expected a redirect');
    }

    private function dies(array $get): string
    {
        $_GET = $get;
        try {
            Avarewase_SSO_OAuth::handle_login_actions();
        } catch (WpDie $d) {
            return $d->getMessage();
        }
        $this->fail('Expected the login to be refused');
    }

    /** Starts a flow and returns [state, authorize-url query]. */
    private function start(array $extra = []): array
    {
        $url = $this->run_action(['avarewase_sso' => 'start'] + $extra);
        parse_str(parse_url($url, PHP_URL_QUERY), $q);

        return [$q['state'], $q, $url];
    }

    private function tokenAndProfile(array $profile): void
    {
        WpStub::$remote = [
            ['body' => json_encode(['access_token' => 'tok'])],
            ['body' => json_encode(['data' => $profile])],
        ];
    }

    /* ---------- start ---------- */

    public function test_start_sends_the_browser_to_the_sso_with_pkce_and_a_state(): void
    {
        [$state, $q, $url] = $this->start();

        $this->assertStringStartsWith('https://sso.test/oauth/authorize?', $url);
        $this->assertSame('code', $q['response_type']);
        $this->assertSame('client-1', $q['client_id']);
        $this->assertSame('S256', $q['code_challenge_method']);
        $this->assertSame('https://wp.test/wp-login.php?avarewase_sso=callback', $q['redirect_uri']);
        $this->assertSame(32, strlen($state));

        $saved = WpStub::$transients['avarewase_sso_'.$state];
        $expected = rtrim(strtr(base64_encode(hash('sha256', $saved['v'], true)), '+/', '-_'), '=');
        $this->assertSame($expected, $q['code_challenge']);
        $this->assertGreaterThanOrEqual(43, strlen($saved['v']));
    }

    public function test_every_start_gets_a_fresh_state_and_verifier(): void
    {
        [$a] = $this->start();
        [$b] = $this->start();

        $this->assertNotSame($a, $b);
        $this->assertNotSame(WpStub::$transients['avarewase_sso_'.$a]['v'], WpStub::$transients['avarewase_sso_'.$b]['v']);
    }

    public function test_start_refuses_when_the_plugin_is_not_configured(): void
    {
        $this->setting('client_secret', '');

        $this->assertStringContainsString('not configured', $this->dies(['avarewase_sso' => 'start']));
    }

    public function test_start_refuses_a_non_https_sso_url(): void
    {
        $this->setting('base_url', 'http://sso.test');

        $this->assertStringContainsString('not configured', $this->dies(['avarewase_sso' => 'start']));
    }

    public function test_redirect_to_an_external_site_is_replaced_by_the_admin_url(): void
    {
        [$state] = $this->start(['redirect_to' => 'https://evil.example/phish']);

        $this->assertSame('https://wp.test/wp-admin/', WpStub::$transients['avarewase_sso_'.$state]['to']);
    }

    public function test_redirect_to_a_local_page_is_kept(): void
    {
        [$state] = $this->start(['redirect_to' => 'https://wp.test/members']);

        $this->assertSame('https://wp.test/members', WpStub::$transients['avarewase_sso_'.$state]['to']);
    }

    /* ---------- callback ---------- */

    public function test_the_callback_signs_the_user_in_and_returns_to_the_saved_page(): void
    {
        [$state] = $this->start(['redirect_to' => 'https://wp.test/members']);
        $this->tokenAndProfile(['sub' => 'sub-1', 'email' => 'dina@example.com', 'email_verified' => true, 'name' => 'Dina']);
        $_COOKIE[self::COOKIE] = $state;

        $url = $this->run_action(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']);

        $this->assertSame('https://wp.test/members', $url);
        $this->assertCount(1, WpStub::$authCookies);
        $this->assertFalse(WpStub::$authCookies[0][1], 'no remember-me by default');
        $this->assertSame('wp_login', WpStub::$actions[0][0]);

        [, $tokenUrl, $tokenArgs] = WpStub::$remoteCalls[0];
        $this->assertSame('https://sso.test/oauth/token', $tokenUrl);
        $this->assertSame('abc', $tokenArgs['body']['code']);
        $this->assertSame('shh', $tokenArgs['body']['client_secret']);
        $this->assertSame('authorization_code', $tokenArgs['body']['grant_type']);
        $this->assertSame('Bearer tok', WpStub::$remoteCalls[1][2]['headers']['Authorization']);
    }

    public function test_the_code_verifier_sent_to_the_sso_is_the_one_from_start(): void
    {
        [$state] = $this->start();
        $verifier = WpStub::$transients['avarewase_sso_'.$state]['v'];
        $this->tokenAndProfile(['sub' => 'sub-1', 'email' => 'dina@example.com', 'email_verified' => true]);
        $_COOKIE[self::COOKIE] = $state;

        $this->run_action(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']);

        $this->assertSame($verifier, WpStub::$remoteCalls[0][2]['body']['code_verifier']);
    }

    public function test_a_callback_without_the_browser_cookie_is_refused(): void
    {
        [$state] = $this->start();
        $this->tokenAndProfile(['sub' => 'sub-1', 'email' => 'dina@example.com', 'email_verified' => true]);

        $this->assertStringContainsString('Invalid or expired', $this->dies(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']));
        $this->assertSame([], WpStub::$remoteCalls, 'the code must not even be exchanged');
        $this->assertSame([], WpStub::$authCookies);
    }

    public function test_a_callback_whose_cookie_belongs_to_another_flow_is_refused(): void
    {
        [$state] = $this->start();
        [$attackerState] = $this->start();
        $_COOKIE[self::COOKIE] = $attackerState;

        $this->assertStringContainsString('Invalid or expired', $this->dies(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']));
        $this->assertSame([], WpStub::$authCookies);
    }

    public function test_an_unknown_state_is_refused(): void
    {
        $_COOKIE[self::COOKIE] = 'forged';

        $this->assertStringContainsString('Invalid or expired', $this->dies(['avarewase_sso' => 'callback', 'state' => 'forged', 'code' => 'abc']));
    }

    public function test_a_missing_code_is_refused(): void
    {
        [$state] = $this->start();
        $_COOKIE[self::COOKIE] = $state;

        $this->assertStringContainsString('Invalid or expired', $this->dies(['avarewase_sso' => 'callback', 'state' => $state]));
    }

    public function test_a_state_can_only_be_used_once(): void
    {
        [$state] = $this->start();
        $this->tokenAndProfile(['sub' => 'sub-1', 'email' => 'dina@example.com', 'email_verified' => true]);
        $_COOKIE[self::COOKIE] = $state;
        $this->run_action(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']);

        $_COOKIE[self::COOKIE] = $state;
        $this->assertStringContainsString('Invalid or expired', $this->dies(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']));
        $this->assertCount(1, WpStub::$authCookies);
    }

    public function test_a_failed_attempt_still_burns_the_state(): void
    {
        [$state] = $this->start();
        $this->dies(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']);

        $this->assertArrayNotHasKey('avarewase_sso_'.$state, WpStub::$transients);
    }

    public function test_an_error_from_the_sso_is_shown_escaped_and_signs_nobody_in(): void
    {
        $message = $this->dies(['avarewase_sso' => 'callback', 'error' => '<script>alert(1)</script>']);

        $this->assertStringNotContainsString('<script>', $message);
        $this->assertSame([], WpStub::$authCookies);
    }

    public function test_a_failed_token_exchange_signs_nobody_in(): void
    {
        [$state] = $this->start();
        WpStub::$remote = [['body' => json_encode(['error' => 'invalid_grant'])]];
        $_COOKIE[self::COOKIE] = $state;

        $this->assertStringContainsString('Could not obtain a token', $this->dies(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']));
        $this->assertSame([], WpStub::$authCookies);
    }

    public function test_a_profile_without_sub_signs_nobody_in(): void
    {
        [$state] = $this->start();
        $this->tokenAndProfile(['email' => 'dina@example.com', 'email_verified' => true]);
        $_COOKIE[self::COOKIE] = $state;

        $this->assertStringContainsString('Could not read your profile', $this->dies(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']));
        $this->assertSame([], WpStub::$authCookies);
    }

    public function test_an_unflattened_userinfo_response_is_accepted_too(): void
    {
        [$state] = $this->start();
        WpStub::$remote = [
            ['body' => json_encode(['access_token' => 'tok'])],
            ['body' => json_encode(['sub' => 'sub-1', 'email' => 'dina@example.com', 'email_verified' => true])],
        ];
        $_COOKIE[self::COOKIE] = $state;

        $this->run_action(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']);

        $this->assertCount(1, WpStub::$authCookies);
    }

    public function test_an_administrator_is_not_signed_in_through_an_email_match(): void
    {
        WpStub::addUser('boss', 'dina@example.com', 'administrator');
        [$state] = $this->start();
        $this->tokenAndProfile(['sub' => 'sub-1', 'email' => 'dina@example.com', 'email_verified' => true]);
        $_COOKIE[self::COOKIE] = $state;

        $this->assertStringContainsString('Administrator accounts cannot be linked', $this->dies(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']));
        $this->assertSame([], WpStub::$authCookies);
    }

    public function test_remember_me_is_off_unless_a_filter_turns_it_on(): void
    {
        WpStub::$filters['avarewase_sso_remember'] = fn () => true;
        [$state] = $this->start();
        $this->tokenAndProfile(['sub' => 'sub-1', 'email' => 'dina@example.com', 'email_verified' => true]);
        $_COOKIE[self::COOKIE] = $state;

        $this->run_action(['avarewase_sso' => 'callback', 'state' => $state, 'code' => 'abc']);

        $this->assertTrue(WpStub::$authCookies[0][1]);
    }

    /* ---------- login button ---------- */

    public function test_the_login_button_escapes_a_hostile_redirect_to(): void
    {
        $_REQUEST['redirect_to'] = '"><script>alert(1)</script>';

        ob_start();
        Avarewase_SSO_OAuth::login_button_below_form();
        $html = ob_get_clean();

        $this->assertStringNotContainsString('<script>alert', $html);
    }

    public function test_the_login_button_is_hidden_until_configured(): void
    {
        $this->setting('client_id', '');

        ob_start();
        Avarewase_SSO_OAuth::login_button_below_form();

        $this->assertSame('', ob_get_clean());
        $this->assertSame('', Avarewase_SSO_OAuth::shortcode());
    }
}
