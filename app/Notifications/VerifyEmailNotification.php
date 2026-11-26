<?php

namespace App\Notifications;

use App\Services\EmailVerificationService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;

/**
 * Mails a signed link that proves the member controls their email address.
 * Client apps (e.g. the WordPress plugin) only link or create accounts by
 * email once the SSO reports email_verified, so this is what enables that.
 */
class VerifyEmailNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * @return string[]
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        // The hash binds the link to the address it was sent to: if the email
        // changes before the link is used, the old link no longer verifies.
        $url = URL::temporarySignedRoute(
            'email.verify',
            now()->addHours(EmailVerificationService::LINK_TTL_HOURS),
            ['user' => $notifiable->uuid, 'hash' => EmailVerificationService::hashFor((string) $notifiable->email)],
        );

        return (new MailMessage)
            ->subject('Verify your Avarewase email address')
            ->greeting("Hi {$notifiable->name},")
            ->line('Please confirm that this is your email address for your Avarewase account.')
            ->action('Verify email address', $url)
            ->line('This link expires in '.EmailVerificationService::LINK_TTL_HOURS.' hours.')
            ->line("If you don't have an Avarewase account, you can ignore this email.");
    }
}
