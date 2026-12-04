<?php

namespace App\Enums;

enum OAuthScope: string
{
    case OpenId = 'openid';
    case Profile = 'profile';
    case Email = 'email';
    // Only the membership code (not the rest of the church profile), for apps that identify
    // people by it. Not a default scope: an app must ask for it and the user must consent.
    case Membership = 'membership';

    public function description(): string
    {
        return match ($this) {
            self::OpenId => 'Know that you have an Avarewase account',
            self::Profile => 'View your name and profile picture',
            self::Email => 'View your email address',
            self::Membership => 'View your membership code',
        };
    }
}
