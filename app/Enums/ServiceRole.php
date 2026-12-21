<?php

namespace App\Enums;

/** What a user is in a service: someone who serves in it, or someone it serves. */
enum ServiceRole: string
{
    case Servant = 'servant';
    case Student = 'student';
}
