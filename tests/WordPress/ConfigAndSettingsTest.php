<?php

namespace Tests\WordPress;

use Avarewase_SSO_Admin;
use Avarewase_SSO_Config;
use WpStub;

class ConfigAndSettingsTest extends PluginTestCase
{
    public function test_the_plugin_needs_a_client_id_a_secret_and_an_https_url(): void
    {
        $this->assertTrue(Avarewase_SSO_Config::configured());

        foreach (['client_id', 'client_secret'] as $key) {
            $this->setUp();
            $this->setting($key, '');
            $this->assertFalse(Avarewase_SSO_Config::configured(), $key);
        }

        $this->setUp();
        $this->setting('base_url', 'http://sso.test');
        $this->assertFalse(Avarewase_SSO_Config::configured());

        $this->setting('base_url', 'ftp://sso.test');
        $this->assertFalse(Avarewase_SSO_Config::configured());

        $this->setting('base_url', 'not a url');
        $this->assertFalse(Avarewase_SSO_Config::configured());
    }

    public function test_plain_http_is_only_allowed_through_the_dev_filter(): void
    {
        $this->setting('base_url', 'http://localhost:8000');
        WpStub::$filters['avarewase_sso_allow_insecure_base'] = fn () => true;

        $this->assertTrue(Avarewase_SSO_Config::configured());
    }

    public function test_a_role_with_any_administrative_capability_is_not_safe(): void
    {
        foreach (['subscriber', 'contributor', 'author'] as $role) {
            $this->assertTrue(Avarewase_SSO_Config::role_is_safe($role), $role);
        }
        foreach (['editor', 'administrator', 'missing-role'] as $role) {
            $this->assertFalse(Avarewase_SSO_Config::role_is_safe($role), $role);
        }
    }

    public function test_every_dangerous_capability_makes_an_account_privileged(): void
    {
        foreach (Avarewase_SSO_Config::DANGEROUS_CAPS as $cap) {
            $user = WpStub::addUser('u-'.$cap, $cap.'@example.com');
            $user->caps = ['read', $cap];

            $this->assertTrue(Avarewase_SSO_Config::is_privileged($user), $cap);
        }

        $this->assertFalse(Avarewase_SSO_Config::is_privileged(WpStub::addUser('plain', 'plain@example.com', 'author')));
    }

    /* ---------- settings sanitiser ---------- */

    private function sanitize(array $input): array
    {
        Avarewase_SSO_Admin::register_settings();

        return (WpStub::$sanitizeCallback)($input);
    }

    public function test_a_non_https_base_url_is_rejected_and_the_old_one_kept(): void
    {
        $out = $this->sanitize(['base_url' => 'http://evil.test', 'default_role' => 'subscriber']);

        $this->assertSame('https://sso.test', $out['base_url']);
        $this->assertContains('base_url', WpStub::$settingsErrors);
    }

    public function test_blank_secret_fields_keep_the_stored_secrets(): void
    {
        $out = $this->sanitize(['base_url' => 'https://sso.test', 'client_secret' => '', 'logout_secret' => '  ']);

        $this->assertSame('shh', $out['client_secret']);
        $this->assertSame(self::SECRET, $out['logout_secret']);
    }

    public function test_new_secrets_replace_the_stored_ones(): void
    {
        $out = $this->sanitize(['base_url' => 'https://sso.test', 'client_secret' => ' new ', 'logout_secret' => 'new-logout']);

        $this->assertSame('new', $out['client_secret']);
        $this->assertSame('new-logout', $out['logout_secret']);
    }

    public function test_an_administrative_default_role_is_reset_to_subscriber(): void
    {
        foreach (['administrator', 'editor'] as $role) {
            WpStub::$settingsErrors = [];
            $out = $this->sanitize(['base_url' => 'https://sso.test', 'default_role' => $role]);

            $this->assertSame('subscriber', $out['default_role'], $role);
            $this->assertContains('default_role', WpStub::$settingsErrors);
        }
    }

    public function test_auto_create_is_off_unless_ticked(): void
    {
        $this->assertSame('0', $this->sanitize(['base_url' => 'https://sso.test'])['auto_create']);
        $this->assertSame('1', $this->sanitize(['base_url' => 'https://sso.test', 'auto_create' => '1'])['auto_create']);
    }
}
