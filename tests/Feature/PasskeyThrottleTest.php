<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * Passkey endpoints must cope with many people behind one public IP
 * (church Wi-Fi), unlike the package default of 6 requests a minute.
 */
class PasskeyThrottleTest extends TestCase
{
    public function test_many_sign_in_attempts_from_one_ip_are_not_throttled(): void
    {
        // Each sign-in is an options request plus a verification; 20 people on one
        // network in a minute is 40 requests, far past the package default of 6.
        for ($i = 0; $i < 40; $i++) {
            $this->getJson('/passkeys/login/options')->assertOk();
        }
    }

    public function test_a_flood_from_one_ip_is_still_limited(): void
    {
        for ($i = 0; $i < 60; $i++) {
            $this->getJson('/passkeys/login/options')->assertOk();
        }

        $this->getJson('/passkeys/login/options')->assertStatus(429);
    }
}
