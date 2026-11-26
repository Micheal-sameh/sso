<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\EmailVerificationService;
use Illuminate\Console\Command;

/**
 * One-off backfill: email a verification link to every active member who has
 * an email address that was never verified (before verification existed,
 * nothing set email_verified_at, so client apps saw every email as unverified).
 */
class SendVerificationEmails extends Command
{
    protected $signature = 'users:send-verification-emails {--dry-run : Only count the members who would be emailed}';

    protected $description = 'Send an email verification link to every active member with an unverified email';

    public function handle(EmailVerificationService $verification): int
    {
        $query = User::query()
            ->where('is_active', true)
            ->whereNotNull('email')
            ->where('email', '!=', '')
            ->whereNull('email_verified_at');

        if ($this->option('dry-run')) {
            $this->info($query->count().' member(s) would be sent a verification link.');

            return self::SUCCESS;
        }

        $sent = 0;
        $query->chunkById(200, function ($users) use ($verification, &$sent) {
            foreach ($users as $user) {
                $sent += $verification->send($user) ? 1 : 0;
            }
        });

        $this->info("Queued {$sent} verification email(s).");

        return self::SUCCESS;
    }
}
