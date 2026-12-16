<?php

namespace Tests\WordPress;

use Avarewase_SSO_Backchannel;
use WP_REST_Request;
use WpStub;

class BackchannelTest extends PluginTestCase
{
    private function payload(array $over = []): array
    {
        return array_merge([
            'event' => 'user.access_revoked',
            'client_id' => 'client-1',
            'sub' => 'sub-1',
            'revoked_at' => gmdate('c'),
            'nonce' => bin2hex(random_bytes(8)),
        ], $over);
    }

    /** Signs exactly like the SSO's NotifyClientLogoutJob. */
    private function send(array $payload, ?string $secret = null, ?string $header = null)
    {
        $body = json_encode($payload);
        $header ??= 'sha256='.hash_hmac('sha256', $body, $secret ?? self::SECRET);

        return Avarewase_SSO_Backchannel::handle_backchannel(new WP_REST_Request($body, ['x_sso_signature' => $header]));
    }

    private function linkedUser(): int
    {
        return WpStub::addUser('dina', 'dina@example.com', 'subscriber', ['avarewase_sub' => 'sub-1'])->ID;
    }

    public function test_a_valid_revocation_ends_every_session_of_the_user(): void
    {
        $id = $this->linkedUser();

        $response = $this->send($this->payload());

        $this->assertSame(200, $response->status);
        $this->assertSame([$id], WpStub::$destroyedSessions);
    }

    public function test_a_wrong_secret_is_rejected(): void
    {
        $this->linkedUser();

        $this->assertSame(401, $this->send($this->payload(), 'not-the-secret')->status);
        $this->assertSame([], WpStub::$destroyedSessions);
    }

    public function test_a_missing_or_malformed_signature_is_rejected(): void
    {
        $this->linkedUser();
        $good = hash_hmac('sha256', json_encode($payload = $this->payload()), self::SECRET);

        foreach (['', 'sha256=', $good, 'sha1='.$good, 'sha256=deadbeef'] as $header) {
            $this->assertSame(401, $this->send($payload, null, $header)->status, $header);
        }
        $this->assertSame([], WpStub::$destroyedSessions);
    }

    public function test_a_tampered_body_is_rejected(): void
    {
        $this->linkedUser();
        $signature = 'sha256='.hash_hmac('sha256', json_encode($this->payload(['sub' => 'sub-1', 'nonce' => 'n'])), self::SECRET);

        $response = $this->send($this->payload(['sub' => 'sub-1', 'nonce' => 'n2']), null, $signature);

        $this->assertSame(401, $response->status);
    }

    public function test_nothing_is_accepted_while_no_logout_secret_is_configured(): void
    {
        $this->linkedUser();
        $this->setting('logout_secret', '');

        // A signature made with an empty key must not validate.
        $this->assertSame(401, $this->send($this->payload(), '')->status);
        $this->assertSame([], WpStub::$destroyedSessions);
    }

    public function test_a_webhook_meant_for_another_client_is_rejected(): void
    {
        $this->linkedUser();

        $this->assertSame(400, $this->send($this->payload(['client_id' => 'other-client']))->status);
        $this->assertSame([], WpStub::$destroyedSessions);
    }

    public function test_a_payload_without_sub_or_nonce_is_rejected(): void
    {
        $this->linkedUser();

        $this->assertSame(400, $this->send($this->payload(['sub' => '']))->status);
        $this->assertSame(400, $this->send($this->payload(['nonce' => '']))->status);
        $this->assertSame(400, $this->send(['client_id' => 'client-1'])->status);
    }

    public function test_a_non_json_body_with_a_valid_signature_is_rejected(): void
    {
        $body = 'not json';
        $header = 'sha256='.hash_hmac('sha256', $body, self::SECRET);

        $response = Avarewase_SSO_Backchannel::handle_backchannel(new WP_REST_Request($body, ['x_sso_signature' => $header]));

        $this->assertSame(400, $response->status);
    }

    public function test_a_stale_or_future_dated_webhook_is_rejected(): void
    {
        $this->linkedUser();

        $this->assertSame(400, $this->send($this->payload(['revoked_at' => gmdate('c', time() - 3600)]))->status);
        $this->assertSame(400, $this->send($this->payload(['revoked_at' => gmdate('c', time() + 3600)]))->status);
        $this->assertSame(400, $this->send($this->payload(['revoked_at' => 'garbage']))->status);
        $this->assertSame(400, $this->send($this->payload(['revoked_at' => null]))->status);
        $this->assertSame([], WpStub::$destroyedSessions);
    }

    public function test_a_replayed_webhook_is_not_applied_twice(): void
    {
        $this->linkedUser();
        $payload = $this->payload();

        $this->send($payload);
        $second = $this->send($payload);

        $this->assertSame(200, $second->status);
        $this->assertTrue($second->data['duplicate']);
        $this->assertCount(1, WpStub::$destroyedSessions);
    }

    public function test_an_unknown_sub_is_acknowledged_without_touching_anyone(): void
    {
        WpStub::addUser('x', 'x@example.com', 'subscriber', ['avarewase_sub' => 'someone-else']);

        $response = $this->send($this->payload());

        $this->assertSame(200, $response->status);
        $this->assertFalse($response->data['linked']);
        $this->assertSame([], WpStub::$destroyedSessions);
    }

    public function test_deactivating_the_user_ends_their_sessions(): void
    {
        $id = $this->linkedUser();

        $this->send($this->payload(['event' => 'user.updated', 'is_active' => false, 'updated_at' => gmdate('c')]));

        $this->assertSame([$id], WpStub::$destroyedSessions);
    }

    public function test_a_normal_profile_update_keeps_the_sessions(): void
    {
        $this->linkedUser();

        $this->send($this->payload(['event' => 'user.updated', 'is_active' => true, 'updated_at' => gmdate('c'),
            'name' => 'Dina Z', 'changed_at' => '2026-12-16T10:00:00+00:00']));

        $this->assertSame([], WpStub::$destroyedSessions);
    }

    public function test_a_profile_update_changes_the_display_name_only(): void
    {
        $id = $this->linkedUser();

        $this->send($this->payload(['event' => 'user.updated', 'updated_at' => gmdate('c'),
            'name' => '<b>Dina Z</b>', 'changed_at' => '2026-12-16T10:00:00+00:00', 'email' => 'evil@example.com']));

        $this->assertSame('Dina Z', WpStub::$users[$id]->display_name);
        $this->assertSame(['ID' => $id, 'display_name' => 'Dina Z'], WpStub::$updatedUsers[0]);
    }

    public function test_an_older_update_arriving_late_is_ignored(): void
    {
        $id = $this->linkedUser();
        $update = fn (string $name, string $changed) => $this->send($this->payload([
            'event' => 'user.updated', 'updated_at' => gmdate('c'), 'name' => $name, 'changed_at' => $changed,
        ]));

        $update('Newer', '2026-12-16T12:00:00+00:00');
        $update('Older', '2026-12-16T11:00:00+00:00');

        $this->assertSame('Newer', WpStub::$users[$id]->display_name);
    }

    public function test_an_update_without_a_name_or_changed_at_changes_nothing(): void
    {
        $id = $this->linkedUser();

        $this->send($this->payload(['event' => 'user.updated', 'updated_at' => gmdate('c'), 'changed_at' => '2026-12-16T10:00:00+00:00']));
        $this->send($this->payload(['event' => 'user.updated', 'updated_at' => gmdate('c'), 'name' => 'No Time']));

        $this->assertSame([], WpStub::$updatedUsers);
        $this->assertSame('dina', WpStub::$users[$id]->display_name);
    }

    public function test_an_unknown_event_does_nothing(): void
    {
        $this->linkedUser();

        $this->assertSame(200, $this->send($this->payload(['event' => 'user.something_else']))->status);
        $this->assertSame([], WpStub::$destroyedSessions);
        $this->assertSame([], WpStub::$updatedUsers);
    }
}
