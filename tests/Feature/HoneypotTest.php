<?php

namespace Tests\Feature;

use App\Http\Middleware\Honeypot;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\MysqlFeatureTestCase;

class HoneypotTest extends MysqlFeatureTestCase
{
    /**
     * @return array<string, array{string, string}>
     */
    public static function protectedForms(): array
    {
        return [
            'login' => ['POST', '/login'],
            'forgot password' => ['POST', '/forgot-password'],
            'reset password' => ['POST', '/reset-password'],
            'reset password via link' => ['POST', '/reset-password/link/some-token'],
        ];
    }

    #[DataProvider('protectedForms')]
    public function test_a_filled_honeypot_is_turned_away_before_the_controller(string $method, string $uri): void
    {
        $this->from('/login')
            ->call($method, $uri, [Honeypot::FIELD => 'bot'])
            ->assertRedirect('/login')
            ->assertSessionHas('flash.type', 'error');

        $this->assertGuest();
    }
}
