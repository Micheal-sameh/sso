<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\ClientMeta;
use App\Models\Stage;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;
use Laravel\Passport\Client;
use Tests\MysqlFeatureTestCase;

/**
 * OAuth client registration and token administration: both need the
 * "manage admin access" permission (super admins only).
 */
class ClientManagementTest extends MysqlFeatureTestCase
{
    private function clientPayload(array $overrides = []): array
    {
        return [
            'name' => 'Library',
            'redirect' => 'https://library.example/callback',
            'access_mode' => 'all',
            ...$overrides,
        ];
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get(route('admin.clients.index'))->assertRedirect(route('login'));
        $this->get(route('admin.tokens.index'))->assertRedirect(route('login'));
    }

    public function test_admin_without_manage_permission_is_forbidden(): void
    {
        $client = $this->thirdPartyClient();
        $this->actingAsRole(UserRole::Admin);

        $this->get(route('admin.clients.index'))->assertForbidden();
        $this->post(route('admin.clients.store'), $this->clientPayload())->assertForbidden();
        $this->delete(route('admin.clients.destroy', $client->getKey()))->assertForbidden();
        $this->get(route('admin.tokens.index'))->assertForbidden();

        $this->assertFalse((bool) $client->fresh()->revoked);
        $this->assertSame(0, ClientMeta::count());
    }

    public function test_secretary_is_forbidden(): void
    {
        $this->actingAsRole(UserRole::Secretary);

        $this->get(route('admin.clients.index'))->assertForbidden();
    }

    public function test_super_admin_can_list_clients(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->get(route('admin.clients.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Clients/Index')
                ->where('canManageUserSync', true));
    }

    public function test_super_admin_can_register_a_confidential_client_and_see_its_secret_once(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), $this->clientPayload(['allow_user_sync' => true]))
            ->assertRedirect(route('admin.clients.index'))
            ->assertSessionHas('newClientSecret', fn ($secret) => is_string($secret) && $secret !== '');

        $client = Client::where('name', 'Library')->sole();
        $this->assertDatabaseHas('client_meta', ['oauth_client_id' => $client->getKey()]);
        $this->assertDatabaseHas('external_sync_clients', ['oauth_client_id' => $client->getKey()]);
    }

    public function test_store_rejects_unsafe_redirects_and_missing_access_lists(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), [])->assertSessionHasErrors(['name', 'redirect', 'access_mode']);
        $this->post(route('admin.clients.store'), $this->clientPayload(['redirect' => 'javascript://alert(1)']))
            ->assertSessionHasErrors('redirect');
        $this->post(route('admin.clients.store'), $this->clientPayload(['redirect' => 'http://insecure.example/cb']))
            ->assertSessionHasErrors('redirect');
        $this->post(route('admin.clients.store'), $this->clientPayload(['redirect' => 'https://ok.example/cb#frag']))
            ->assertSessionHasErrors('redirect');
        $this->post(route('admin.clients.store'), $this->clientPayload(['logout_uri' => 'http://insecure.example/logout']))
            ->assertSessionHasErrors('logout_uri');
        $this->post(route('admin.clients.store'), $this->clientPayload(['access_mode' => 'stage']))
            ->assertSessionHasErrors('stage_ids');
        $this->post(route('admin.clients.store'), $this->clientPayload(['access_mode' => 'specific', 'user_ids' => [999999]]))
            ->assertSessionHasErrors('user_ids.0');

        $this->assertSame(0, ClientMeta::count());
    }

    public function test_native_app_scheme_redirect_is_accepted(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->post(route('admin.clients.store'), $this->clientPayload([
            'redirect' => 'com.example.app://callback',
            'is_public_client' => true,
            'access_mode' => 'stage',
            'stage_ids' => [Stage::factory()->create()->id],
        ]))->assertSessionHasNoErrors();

        $this->assertSame(1, ClientMeta::count());
    }

    public function test_super_admin_can_update_a_client(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);
        $this->post(route('admin.clients.store'), $this->clientPayload());
        $client = Client::where('name', 'Library')->sole();

        $this->put(route('admin.clients.update', $client->getKey()), $this->clientPayload(['name' => 'Library v2']))
            ->assertRedirect(route('admin.clients.index'));

        $this->assertSame('Library v2', $client->fresh()->name);
    }

    public function test_updating_an_unknown_client_returns_404(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->put(route('admin.clients.update', '00000000-0000-0000-0000-000000000000'), $this->clientPayload())
            ->assertNotFound();
    }

    public function test_revoking_a_client_revokes_its_tokens(): void
    {
        $client = $this->thirdPartyClient();
        $tokenId = $this->issueAccessToken($this->makeUser(), $client);
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->from(route('admin.clients.index'))
            ->delete(route('admin.clients.destroy', $client->getKey()))
            ->assertSessionHas('flash.type', 'success');

        $this->assertTrue((bool) $client->fresh()->revoked);
        $this->assertTrue((bool) DB::table('oauth_access_tokens')->where('id', $tokenId)->value('revoked'));
    }

    public function test_super_admin_can_list_and_revoke_tokens(): void
    {
        Bus::fake();
        $tokenId = $this->issueAccessToken($this->makeUser());
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->get(route('admin.tokens.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Tokens/Index')
                ->where('tokens.data.0.id', $tokenId));

        $this->from(route('admin.tokens.index'))
            ->delete(route('admin.tokens.revoke', $tokenId))
            ->assertSessionHas('flash.type', 'success');

        $this->assertTrue((bool) DB::table('oauth_access_tokens')->where('id', $tokenId)->value('revoked'));
    }

    public function test_revoking_an_unknown_token_returns_404(): void
    {
        $this->actingAsRole(UserRole::SuperAdmin);

        $this->delete(route('admin.tokens.revoke', 'missing'))->assertNotFound();
    }
}
