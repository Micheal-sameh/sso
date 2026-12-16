<?php

namespace App\Listeners;

use App\Models\AuditLog;
use Illuminate\Support\Facades\Auth;
use Laravel\Passkeys\Events\PasskeyDeleted;
use Laravel\Passkeys\Events\PasskeyRegistered;
use Laravel\Passkeys\Events\PasskeyVerified;

/**
 * Writes passkey registration, sign-in and removal to the audit trail, and
 * remembers which passkey a session was created with so deleting that passkey
 * can end the session (see EnsureSessionIsCurrent).
 */
class AuditPasskeyActivity
{
    /** Session key holding the id of the passkey the session signed in with. */
    public const SESSION_KEY = 'passkey_id';

    public function handle(PasskeyRegistered|PasskeyVerified|PasskeyDeleted $event): void
    {
        $action = match (true) {
            $event instanceof PasskeyRegistered => 'passkey_registered',
            $event instanceof PasskeyVerified => 'passkey_signed_in',
            default => 'passkey_deleted',
        };

        if ($event instanceof PasskeyVerified && request()->hasSession()) {
            request()->session()->put(self::SESSION_KEY, $event->passkey->id);
        }

        try {
            AuditLog::create([
                // The actor: the admin when one removes someone else's passkey; the user
                // themselves otherwise (nobody is signed in yet during a passkey sign-in).
                'user_id' => Auth::id() ?? $event->user->getAuthIdentifier(),
                'action' => $action,
                'model_type' => $event->passkey::class,
                'model_id' => $event->passkey->getKey(),
                'old_values' => null,
                'new_values' => ['user_id' => $event->user->getAuthIdentifier(), 'name' => $event->passkey->name],
                'ip_address' => request()?->ip(),
                'user_agent' => request()?->userAgent(),
            ]);
        } catch (\Throwable) {
            // Never let audit logging break sign-in or passkey management.
        }
    }
}
