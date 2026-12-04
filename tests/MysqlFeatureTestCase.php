<?php

namespace Tests;

use App\Enums\UserRole;
use App\Models\Stage;
use App\Models\User;
use App\Models\UserMfa;
use App\Services\MfaService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use PragmaRX\Google2FA\Google2FA;

/**
 * Base for route-level feature tests.
 *
 * The migrations use MySQL-only SQL, so these need a throwaway MySQL database
 * (never your real one — RefreshDatabase wipes it), e.g.
 * DB_CONNECTION=mysql DB_DATABASE=sso_test php artisan test.
 */
abstract class MysqlFeatureTestCase extends TestCase
{
    use RefreshDatabase;

    /** Plain-text password given to every user made by makeUser(). */
    protected const PASSWORD = 'correct-horse-battery';

    protected function setUp(): void
    {
        if (getenv('DB_CONNECTION') !== 'mysql') {
            $this->markTestSkipped('Requires a throwaway MySQL database (set DB_CONNECTION=mysql, DB_DATABASE=<test db>).');
        }

        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
        $this->withoutVite();

        config([
            'mfa.required' => false,
            // No Turnstile key outside production: the captcha check is skipped.
            'services.turnstile.secret_key' => null,
            // Pages live under resources/ts/pages, not Inertia's default resources/js/Pages.
            'inertia.pages.paths' => [resource_path('ts/pages')],
        ]);
    }

    protected function tearDown(): void
    {
        if ($this->app !== null) {
            Cache::flush();
        }

        parent::tearDown();
    }

    /**
     * A user with the given role (column + spatie role), reloaded so database
     * column defaults are populated as they would be on a real request.
     */
    protected function makeUser(UserRole $role = UserRole::User, array $attributes = []): User
    {
        return User::factory()
            ->role($role)
            ->create([
                'stage_id' => Stage::query()->value('id') ?? Stage::factory()->create()->id,
                'password' => self::PASSWORD,
                ...$attributes,
            ])
            ->fresh();
    }

    protected function actingAsRole(UserRole $role): User
    {
        $user = $this->makeUser($role);
        $this->actingAs($user);

        return $user;
    }

    /** A third-party app registered through the consent-screen (authorization code) flow. */
    protected function thirdPartyClient(string $name = 'Third party'): Client
    {
        return app(ClientRepository::class)->createAuthorizationCodeGrantClient($name, ['https://third.example/callback']);
    }

    /** The personal-access client behind this SSO's own first-party apps. */
    protected function firstPartyClient(): Client
    {
        return app(ClientRepository::class)->createPersonalAccessGrantClient('Mobile', 'users');
    }

    /**
     * Store an active access-token row for the user, as if they had authorised
     * the client. Returns the token id.
     */
    protected function issueAccessToken(User $user, ?Client $client = null): string
    {
        $id = Str::random(80);

        DB::table('oauth_access_tokens')->insert([
            'id' => $id,
            'user_id' => $user->id,
            'client_id' => ($client ?? $this->thirdPartyClient())->getKey(),
            'name' => null,
            'scopes' => '[]',
            'revoked' => false,
            'created_at' => now(),
            'updated_at' => now(),
            'expires_at' => now()->addDay(),
        ]);

        return $id;
    }

    protected function enrolMfa(User $user): string
    {
        $secret = app(MfaService::class)->generateSecret();
        UserMfa::create(['user_id' => $user->id, 'secret' => $secret, 'is_enabled' => true, 'recovery_codes' => []]);

        return $secret;
    }

    protected function currentOtp(string $secret): string
    {
        return (new Google2FA)->getCurrentOtp($secret);
    }
}
