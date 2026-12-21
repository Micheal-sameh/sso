<?php

namespace App\Enums;

/** How a user proves the second factor at sign-in. */
enum MfaMethod: string
{
    /** A code from an authenticator app the user enrols themselves. */
    case Authenticator = 'authenticator';

    /** A one-time code mailed to the user's verified email address. */
    case Email = 'email';
}
