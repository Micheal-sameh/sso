<?php

/*
 * Minimal WordPress stand-in so the Avarewase SSO plugin's classes can be tested
 * without a WordPress install. Only what the plugin calls is stubbed; the state
 * lives in WpStub and is wiped by every test (see PluginTestCase).
 */

require_once dirname(__DIR__, 2).'/vendor/autoload.php';

define('ABSPATH', __DIR__.'/');
define('MINUTE_IN_SECONDS', 60);
define('HOUR_IN_SECONDS', 3600);
define('COOKIEPATH', '/');
define('COOKIE_DOMAIN', '');

class WpStub
{
    public static array $options = [];

    public static array $roles = [];

    /** @var array<int, WP_User> */
    public static array $users = [];

    /** @var array<int, array<string, mixed>> */
    public static array $meta = [];

    public static array $transients = [];

    public static array $filters = [];

    public static array $superAdmins = [];

    public static array $remote = [];

    public static array $remoteCalls = [];

    public static array $authCookies = [];

    public static array $actions = [];

    public static array $insertedUsers = [];

    public static array $settingsErrors = [];

    public static array $destroyedSessions = [];

    public static array $updatedUsers = [];

    public static $sanitizeCallback = null;

    private static int $nextId = 1;

    public static function reset(): void
    {
        self::$options = [];
        self::$users = [];
        self::$meta = [];
        self::$transients = [];
        self::$filters = [];
        self::$superAdmins = [];
        self::$remote = [];
        self::$remoteCalls = [];
        self::$authCookies = [];
        self::$actions = [];
        self::$insertedUsers = [];
        self::$settingsErrors = [];
        self::$destroyedSessions = [];
        self::$updatedUsers = [];
        self::$sanitizeCallback = null;
        self::$nextId = 1;

        // Core's default roles, with the capabilities that matter to the plugin.
        self::$roles = [
            'subscriber' => ['read'],
            'contributor' => ['read', 'edit_posts'],
            'author' => ['read', 'edit_posts', 'publish_posts', 'upload_files'],
            'editor' => ['read', 'edit_posts', 'publish_posts', 'edit_others_posts', 'unfiltered_html'],
            'administrator' => ['read', 'manage_options', 'edit_users', 'promote_users', 'install_plugins', 'unfiltered_html'],
        ];

        $_GET = [];
        $_REQUEST = [];
        $_COOKIE = [];
    }

    public static function addUser(string $login, string $email, string $role = 'subscriber', array $meta = []): WP_User
    {
        $user = new WP_User(self::$nextId++, $login, $email, self::$roles[$role] ?? []);
        $user->roles = [$role];
        self::$users[$user->ID] = $user;
        self::$meta[$user->ID] = $meta;

        return $user;
    }
}

class WP_User
{
    public array $roles = [];

    public string $display_name = '';

    public function __construct(public int $ID, public string $user_login, public string $user_email, public array $caps = [])
    {
        $this->display_name = $user_login;
    }
}

class WP_Error
{
    public function __construct(public string $code = '', public string $message = '') {}

    public function get_error_message(): string
    {
        return $this->message;
    }

    public function get_error_code(): string
    {
        return $this->code;
    }
}

class WP_Role
{
    public function __construct(private array $caps) {}

    public function has_cap(string $cap): bool
    {
        return in_array($cap, $this->caps, true);
    }
}

class WP_REST_Request
{
    public function __construct(private string $body, private array $headers = []) {}

    public function get_body(): string
    {
        return $this->body;
    }

    public function get_header(string $name): ?string
    {
        return $this->headers[strtolower($name)] ?? null;
    }
}

class WP_REST_Response
{
    public function __construct(public $data = null, public int $status = 200) {}
}

class WP_Session_Tokens
{
    public function __construct(private int $userId) {}

    public static function get_instance(int $userId): self
    {
        return new self($userId);
    }

    public function destroy_all(): void
    {
        WpStub::$destroyedSessions[] = $this->userId;
    }
}

/** Thrown where WordPress would exit, so a test can observe what the plugin was about to do. */
class WpDie extends RuntimeException {}

class WpRedirect extends RuntimeException {}

/* ---------- options / hooks ---------- */

function get_option(string $name, $default = false)
{
    return WpStub::$options[$name] ?? $default;
}

function apply_filters(string $hook, $value, ...$args)
{
    return isset(WpStub::$filters[$hook]) ? (WpStub::$filters[$hook])($value, ...$args) : $value;
}

function do_action(string $hook, ...$args): void
{
    WpStub::$actions[] = [$hook, $args];
}

function register_setting(string $group, string $name, array $args = []): void
{
    WpStub::$sanitizeCallback = $args['sanitize_callback'] ?? null;
}

function add_settings_error(string $setting, string $code, string $message): void
{
    WpStub::$settingsErrors[] = $code;
}

function register_rest_route(): void {}

/* ---------- sanitising / escaping ---------- */

function sanitize_key(string $key): string
{
    return preg_replace('/[^a-z0-9_\-]/', '', strtolower($key));
}

function sanitize_text_field($value): string
{
    return trim(strip_tags((string) $value));
}

function sanitize_email($email): string
{
    return filter_var(trim((string) $email), FILTER_VALIDATE_EMAIL) ?: '';
}

function sanitize_user(string $name, bool $strict = false): string
{
    return preg_replace('/[^a-z0-9_.\-@ ]/i', '', strip_tags($name));
}

function esc_url_raw(string $url): string
{
    return filter_var($url, FILTER_VALIDATE_URL) ? $url : '';
}

function esc_url(string $url): string
{
    return htmlspecialchars($url, ENT_QUOTES);
}

function esc_html(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES);
}

function esc_attr(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES);
}

function wp_unslash($value)
{
    return $value;
}

/* ---------- urls ---------- */

function untrailingslashit(string $s): string
{
    return rtrim($s, '/');
}

function wp_login_url(): string
{
    return 'https://wp.test/wp-login.php';
}

function admin_url(string $path = ''): string
{
    return 'https://wp.test/wp-admin/'.$path;
}

function rest_url(string $path = ''): string
{
    return 'https://wp.test/wp-json/'.$path;
}

function add_query_arg(string $key, string $value, string $url): string
{
    return $url.(str_contains($url, '?') ? '&' : '?').$key.'='.$value;
}

function wp_parse_url(string $url): array
{
    return parse_url($url) ?: [];
}

function wp_validate_redirect(string $location, string $default = ''): string
{
    return parse_url($location, PHP_URL_HOST) === 'wp.test' ? $location : $default;
}

function is_ssl(): bool
{
    return true;
}

function is_rtl(): bool
{
    return false;
}

function wp_redirect(string $url): void
{
    throw new WpRedirect($url);
}

function wp_safe_redirect(string $url): void
{
    throw new WpRedirect($url);
}

function wp_die(string $message = '', string $title = '', array $args = []): void
{
    throw new WpDie($message);
}

/* ---------- users ---------- */

function is_wp_error($thing): bool
{
    return $thing instanceof WP_Error;
}

function get_role(string $role): ?WP_Role
{
    return isset(WpStub::$roles[$role]) ? new WP_Role(WpStub::$roles[$role]) : null;
}

function is_super_admin(int $id): bool
{
    return in_array($id, WpStub::$superAdmins, true);
}

function user_can(WP_User $user, string $cap): bool
{
    return in_array($cap, $user->caps, true);
}

function get_users(array $args): array
{
    foreach (WpStub::$meta as $id => $meta) {
        if (($meta[$args['meta_key']] ?? null) === $args['meta_value']) {
            return [WpStub::$users[$id]];
        }
    }

    return [];
}

function get_user_by(string $field, $value)
{
    foreach (WpStub::$users as $user) {
        if (($field === 'email' && strcasecmp($user->user_email, $value) === 0) || ($field === 'id' && $user->ID === (int) $value)) {
            return $user;
        }
    }

    return false;
}

function get_user_meta(int $id, string $key, bool $single = false)
{
    return WpStub::$meta[$id][$key] ?? '';
}

function update_user_meta(int $id, string $key, $value): void
{
    WpStub::$meta[$id][$key] = $value;
}

function username_exists(string $login)
{
    foreach (WpStub::$users as $user) {
        if ($user->user_login === $login) {
            return $user->ID;
        }
    }

    return false;
}

function wp_generate_password(int $length = 12): string
{
    return str_repeat('p', $length);
}

function wp_insert_user(array $data)
{
    if (get_user_by('email', $data['user_email'])) {
        return new WP_Error('existing_user_email', 'Sorry, that email address is already used!');
    }
    WpStub::$insertedUsers[] = $data;
    $user = WpStub::addUser($data['user_login'], $data['user_email'], $data['role']);
    $user->display_name = $data['display_name'];

    return $user->ID;
}

function wp_update_user(array $data): void
{
    WpStub::$updatedUsers[] = $data;
    if (isset($data['display_name'])) {
        WpStub::$users[$data['ID']]->display_name = $data['display_name'];
    }
}

function wp_set_current_user(int $id): void {}

function wp_set_auth_cookie(int $id, bool $remember = false): void
{
    WpStub::$authCookies[] = [$id, $remember];
}

/* ---------- transients / http ---------- */

function get_transient(string $key)
{
    return WpStub::$transients[$key] ?? false;
}

function set_transient(string $key, $value, int $ttl = 0): bool
{
    WpStub::$transients[$key] = $value;

    return true;
}

function delete_transient(string $key): bool
{
    unset(WpStub::$transients[$key]);

    return true;
}

function wp_remote_post(string $url, array $args = [])
{
    return wp_stub_remote('POST', $url, $args);
}

function wp_remote_get(string $url, array $args = [])
{
    return wp_stub_remote('GET', $url, $args);
}

function wp_stub_remote(string $method, string $url, array $args)
{
    WpStub::$remoteCalls[] = [$method, $url, $args];

    return array_shift(WpStub::$remote) ?? new WP_Error('http_request_failed', 'no stubbed response');
}

function wp_remote_retrieve_body($response): string
{
    return $response['body'] ?? '';
}

function wp_dropdown_roles($selected = '') {}

function checked($a, $b): void {}

require_once dirname(__DIR__, 2).'/wordpress/avarewase-sso-login/includes/class-avarewase-sso-config.php';
require_once dirname(__DIR__, 2).'/wordpress/avarewase-sso-login/includes/class-avarewase-sso-backchannel.php';
require_once dirname(__DIR__, 2).'/wordpress/avarewase-sso-login/includes/class-avarewase-sso-admin.php';
require_once dirname(__DIR__, 2).'/wordpress/avarewase-sso-login/includes/class-avarewase-sso-users.php';
require_once dirname(__DIR__, 2).'/wordpress/avarewase-sso-login/includes/class-avarewase-sso-oauth.php';
