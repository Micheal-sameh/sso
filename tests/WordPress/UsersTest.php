<?php

namespace Tests\WordPress;

use Avarewase_SSO_Users;
use WP_Error;
use WpStub;

class UsersTest extends PluginTestCase
{
    private function info(array $over = []): array
    {
        return array_merge(['sub' => 'sub-1', 'email' => 'dina@example.com', 'email_verified' => true, 'name' => 'Dina'], $over);
    }

    public function test_an_account_already_linked_by_sub_is_used(): void
    {
        $user = WpStub::addUser('dina', 'old@example.com', 'subscriber', ['avarewase_sub' => 'sub-1']);

        $this->assertSame($user, Avarewase_SSO_Users::resolve_user($this->info(['email' => 'other@example.com'])));
        $this->assertSame([], WpStub::$insertedUsers);
    }

    public function test_a_new_verified_user_is_created_with_the_default_role_and_linked(): void
    {
        $user = Avarewase_SSO_Users::resolve_user($this->info());

        $this->assertSame('dina', $user->user_login);
        $this->assertSame('subscriber', WpStub::$insertedUsers[0]['role']);
        $this->assertSame(40, strlen(WpStub::$insertedUsers[0]['user_pass']));
        $this->assertSame('sub-1', WpStub::$meta[$user->ID]['avarewase_sub']);
    }

    public function test_a_clashing_username_gets_a_number_suffix(): void
    {
        WpStub::addUser('dina', 'someone-else@example.com');

        $this->assertSame('dina1', Avarewase_SSO_Users::resolve_user($this->info())->user_login);
    }

    public function test_an_unverified_email_never_creates_an_account(): void
    {
        $result = Avarewase_SSO_Users::resolve_user($this->info(['email_verified' => false]));

        $this->assertInstanceOf(WP_Error::class, $result);
        $this->assertSame('noemail', $result->get_error_code());
        $this->assertSame([], WpStub::$insertedUsers);
    }

    public function test_a_missing_email_never_creates_an_account(): void
    {
        $result = Avarewase_SSO_Users::resolve_user(['sub' => 'sub-1', 'email_verified' => true]);

        $this->assertSame('noemail', $result->get_error_code());
    }

    public function test_auto_create_off_refuses_unknown_users(): void
    {
        $this->setting('auto_create', '0');

        $this->assertSame('nouser', Avarewase_SSO_Users::resolve_user($this->info())->get_error_code());
        $this->assertSame([], WpStub::$insertedUsers);
    }

    public function test_a_dangerous_default_role_falls_back_to_subscriber(): void
    {
        foreach (['administrator', 'editor', 'nonexistent'] as $role) {
            WpStub::reset();
            $this->setUp();
            $this->setting('default_role', $role);

            Avarewase_SSO_Users::resolve_user($this->info());

            $this->assertSame('subscriber', WpStub::$insertedUsers[0]['role'], $role);
        }
    }

    public function test_a_safe_non_default_role_is_honoured(): void
    {
        $this->setting('default_role', 'author');

        Avarewase_SSO_Users::resolve_user($this->info());

        $this->assertSame('author', WpStub::$insertedUsers[0]['role']);
    }

    public function test_a_verified_email_links_an_ordinary_existing_account(): void
    {
        $user = WpStub::addUser('dina', 'dina@example.com', 'author');

        $this->assertSame($user, Avarewase_SSO_Users::resolve_user($this->info()));
        $this->assertSame('sub-1', WpStub::$meta[$user->ID]['avarewase_sub']);
    }

    public function test_an_unverified_email_does_not_link_an_existing_account(): void
    {
        $user = WpStub::addUser('dina', 'dina@example.com');

        $result = Avarewase_SSO_Users::resolve_user($this->info(['email_verified' => false]));

        $this->assertInstanceOf(WP_Error::class, $result);
        $this->assertArrayNotHasKey('avarewase_sub', WpStub::$meta[$user->ID]);
    }

    public function test_privileged_accounts_are_never_linked_by_email(): void
    {
        // An editor has unfiltered_html, so it counts as privileged too.
        foreach (['administrator', 'editor'] as $role) {
            WpStub::reset();
            $this->setUp();
            $user = WpStub::addUser('boss', 'dina@example.com', $role);

            $result = Avarewase_SSO_Users::resolve_user($this->info());

            $this->assertSame('privileged', $result->get_error_code(), $role);
            $this->assertArrayNotHasKey('avarewase_sub', WpStub::$meta[$user->ID], $role);
        }
    }

    public function test_a_super_admin_is_never_linked_by_email(): void
    {
        $user = WpStub::addUser('boss', 'dina@example.com', 'subscriber');
        WpStub::$superAdmins[] = $user->ID;

        $this->assertSame('privileged', Avarewase_SSO_Users::resolve_user($this->info())->get_error_code());
    }

    public function test_the_privileged_link_filter_can_allow_a_deliberate_link(): void
    {
        $user = WpStub::addUser('boss', 'dina@example.com', 'administrator');
        WpStub::$filters['avarewase_sso_allow_privileged_email_link'] = fn () => true;

        $this->assertSame($user, Avarewase_SSO_Users::resolve_user($this->info()));
    }

    public function test_an_admin_already_linked_by_sub_still_signs_in(): void
    {
        $admin = WpStub::addUser('boss', 'boss@example.com', 'administrator', ['avarewase_sub' => 'sub-1']);

        $this->assertSame($admin, Avarewase_SSO_Users::resolve_user($this->info()));
    }

    public function test_an_account_linked_to_a_different_identity_is_not_taken_over(): void
    {
        $user = WpStub::addUser('dina', 'dina@example.com', 'subscriber', ['avarewase_sub' => 'someone-else']);

        $result = Avarewase_SSO_Users::resolve_user($this->info());

        $this->assertSame('linked', $result->get_error_code());
        $this->assertSame('someone-else', WpStub::$meta[$user->ID]['avarewase_sub']);
    }

    public function test_a_verified_email_already_used_by_an_unlinkable_account_does_not_create_a_duplicate(): void
    {
        WpStub::addUser('boss', 'dina@example.com', 'administrator');

        $this->assertInstanceOf(WP_Error::class, Avarewase_SSO_Users::resolve_user($this->info()));
        $this->assertSame([], WpStub::$insertedUsers);
    }
}
