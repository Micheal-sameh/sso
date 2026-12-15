<?php

/*
 * Passkeys (WebAuthn) for the auth and accounts hosts.
 *
 * A passkey is bound to the relying party ID, which must be the registrable
 * domain shared by both hosts (avarewase.com), so a passkey registered on
 * accounts.avarewase.com also signs in on auth.avarewase.com. Set
 * PASSKEYS_RP_ID in production; it defaults to the APP_URL host for local dev.
 */

$origins = array_filter([
    env('APP_URL'),
    env('AUTH_HOST') ? 'https://'.env('AUTH_HOST') : null,
    env('ACCOUNTS_HOST') ? 'https://'.env('ACCOUNTS_HOST') : null,
]);

return [

    'relying_party_id' => env('PASSKEYS_RP_ID', parse_url((string) env('APP_URL', 'http://localhost'), PHP_URL_HOST)),

    // Origins allowed to complete a WebAuthn ceremony.
    'allowed_origins' => array_values(array_unique($origins)),

    'user_handle_secret' => env('PASSKEYS_USER_HANDLE_SECRET', env('APP_KEY')),

    'timeout' => 60000,

    'guard' => 'web',

    'middleware' => ['web'],

    // Managing passkeys needs a signed-in session only: the app has no
    // password-confirm screen, and the routes already sit behind `auth`.
    'management_middleware' => [],

    'throttle' => 'throttle:6,1',

    'redirect' => '/',

];
