<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WhatsAppService
{
    /**
     * Send an approved WhatsApp template message via the Meta WhatsApp Cloud API.
     *
     * Business-initiated messages (i.e. not a reply within a customer's 24h
     * session window) can only be sent using a pre-approved template, so this
     * always sends a template rather than free-form text. Failures are logged
     * rather than thrown, since a WhatsApp outage shouldn't fail the caller's
     * otherwise-successful operation.
     *
     * @param  string[]  $bodyParams  Values for the template's body placeholders, in order.
     */
    public function sendTemplateMessage(string $to, string $template, string $language, array $bodyParams = []): bool
    {
        $phoneNumberId = config('services.whatsapp.phone_number_id');
        $token = config('services.whatsapp.token');
        $apiVersion = config('services.whatsapp.api_version');

        $response = Http::withToken($token)
            ->post("https://graph.facebook.com/{$apiVersion}/{$phoneNumberId}/messages", [
                'messaging_product' => 'whatsapp',
                'to' => $to,
                'type' => 'template',
                'template' => [
                    'name' => $template,
                    'language' => ['code' => $language],
                    'components' => empty($bodyParams) ? [] : [
                        [
                            'type' => 'body',
                            'parameters' => array_map(fn (string $value) => ['type' => 'text', 'text' => $value], $bodyParams),
                        ],
                    ],
                ],
            ]);

        if ($response->failed()) {
            Log::error('WhatsApp template message failed to send', [
                'to' => $to,
                'template' => $template,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
        }

        return $response->successful();
    }
}
