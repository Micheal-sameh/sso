<?php

namespace App\Http\Requests;

use App\Enums\ServiceRole;
use App\Enums\UserClaim;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OAuthClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            // Laravel's built-in "url" rule only accepts a fixed whitelist of
            // known URI schemes, which excludes bespoke reverse-DNS mobile
            // app schemes (e.g. "com.avarewase.passport://callback") used by
            // native OAuth clients (RFC 8252). Accept any syntactically valid
            // "scheme://..." URI instead, in addition to normal http(s) URLs.
            'redirect' => ['required', 'string', 'max:2048', 'regex:/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/\S+$/', function ($attribute, $value, $fail) {
                $scheme = strtolower((string) parse_url($value, PHP_URL_SCHEME));
                $host = parse_url($value, PHP_URL_HOST);

                if (in_array($scheme, ['javascript', 'data', 'vbscript', 'file', 'blob', 'about'], true)) {
                    $fail('This redirect URI scheme is not allowed.');
                } elseif ($scheme === 'http' && ! in_array($host, ['localhost', '127.0.0.1'], true)) {
                    $fail('Redirect URIs must use https:// (http is only allowed for localhost).');
                } elseif (str_contains($value, '#')) {
                    $fail('Redirect URIs must not contain a fragment.');
                }
            }],
            'homepage_url' => ['nullable', 'url:http,https'],
            // https-only: this URL receives a signed webhook carrying a
            // user's OIDC sub over plain HTTP would let it be tampered
            // with in transit. localhost/127.0.0.1 are exempted so local
            // development against a client app running without TLS still works.
            'logout_uri' => ['nullable', 'url:http,https', function ($attribute, $value, $fail) {
                $host = parse_url($value, PHP_URL_HOST);

                if (! str_starts_with($value, 'https://') && ! in_array($host, ['localhost', '127.0.0.1'], true)) {
                    $fail('The logout webhook URL must use https://.');
                }
            }],
            'app_logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'is_internal' => ['boolean'],
            'shared_claims_customized' => ['boolean'],
            'shared_claims' => ['nullable', 'array'],
            'shared_claims.*' => [Rule::enum(UserClaim::class)],
            'is_public_client' => ['boolean'],
            'grant_type' => ['nullable', 'in:'.(config('passport.implicit_grant') ? 'authorization_code,implicit' : 'authorization_code')],
            'access_mode' => ['required', 'in:all,stage,specific,group,all_except_users,service,selected', function ($attribute, $value, $fail) {
                $chosen = array_merge(
                    $this->array('stage_ids'),
                    $this->array('user_ids'),
                    $this->array('group_ids'),
                    $this->array('service_ids'),
                );

                if ($value === 'selected' && $chosen === []) {
                    $fail('Choose at least one stage, user, group or service.');
                }
            }],
            ...$this->idListRules('stage_ids', 'stage', 'stages'),
            ...$this->idListRules('user_ids', 'specific', 'users'),
            ...$this->idListRules('group_ids', 'group', 'groups'),
            ...$this->idListRules('service_ids', 'service', 'services'),
            'service_role' => ['nullable', Rule::enum(ServiceRole::class)],
            ...$this->idListRules('excluded_user_ids', 'all_except_users', 'users'),
        ];
    }

    /**
     * Rules for a list of record ids that the given access mode requires.
     *
     * @return array<string, array<int, string>>
     */
    private function idListRules(string $field, string $accessMode, string $table): array
    {
        return [
            $field => ["required_if:access_mode,{$accessMode}", 'array'],
            "{$field}.*" => ['integer', "exists:{$table},id"],
        ];
    }
}
