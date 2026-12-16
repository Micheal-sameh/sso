<?php

namespace Tests\WordPress;

use PHPUnit\Framework\TestCase;
use WpStub;

abstract class PluginTestCase extends TestCase
{
    protected const SECRET = 'logout-secret-for-tests';

    protected function setUp(): void
    {
        parent::setUp();
        WpStub::reset();
        WpStub::$options['avarewase_sso_settings'] = [
            'base_url' => 'https://sso.test',
            'client_id' => 'client-1',
            'client_secret' => 'shh',
            'logout_secret' => self::SECRET,
            'auto_create' => '1',
            'default_role' => 'subscriber',
        ];
    }

    protected function setting(string $key, string $value): void
    {
        WpStub::$options['avarewase_sso_settings'][$key] = $value;
    }
}
