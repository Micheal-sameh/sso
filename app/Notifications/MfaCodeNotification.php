<?php

namespace App\Notifications;

use App\Services\MfaService;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Mails the one-time code that completes an email-method sign-in. Sent at once, not queued: the user is waiting on it. */
class MfaCodeNotification extends Notification
{
    public function __construct(private readonly string $code) {}

    /** @return string[] */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Your Avarewase sign-in code')
            ->greeting("Hi {$notifiable->name},")
            ->line('Use this code to finish signing in:')
            ->line("**{$this->code}**")
            ->line('It expires in '.MfaService::EMAIL_CODE_TTL_MINUTES.' minutes and works once.')
            ->line("If you didn't try to sign in, change your password and tell an admin.");
    }
}
