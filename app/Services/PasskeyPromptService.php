<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Cache;

/**
 * Decides whether to show the "set up a passkey" popup. The snooze is kept per
 * user on the server (not in each installed app's own storage), so dismissing
 * it in one of their apps silences it in all of them.
 */
class PasskeyPromptService
{
    private const SNOOZE_DAYS = 7;

    public function shouldPrompt(User $user): bool
    {
        return ! Cache::has($this->key($user)) && ! $user->passkeys()->exists();
    }

    public function snooze(User $user, bool $forever = false): void
    {
        $forever
            ? Cache::forever($this->key($user), 'never')
            : Cache::put($this->key($user), 'later', now()->addDays(self::SNOOZE_DAYS));
    }

    private function key(User $user): string
    {
        return 'passkey-prompt-snoozed:'.$user->id;
    }
}
