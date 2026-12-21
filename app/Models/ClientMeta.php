<?php

namespace App\Models;

use App\Enums\ClientAccessMode;
use App\Enums\ServiceRole;
use App\Enums\UserClaim;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Laravel\Passport\Client;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;

class ClientMeta extends Model implements HasMedia
{
    use InteractsWithMedia;

    protected $table = 'client_meta';

    protected $fillable = [
        'oauth_client_id',
        'app_name',
        'homepage_url',
        'logout_uri',
        'logout_secret',
        'is_internal',
        'is_verified',
        'access_mode',
        'service_role',
        'shared_claims',
    ];

    protected $hidden = [
        'logout_secret',
    ];

    protected $appends = [
        'app_logo_url',
    ];

    protected function casts(): array
    {
        return [
            'is_internal' => 'boolean',
            'is_verified' => 'boolean',
            'access_mode' => ClientAccessMode::class,
            'service_role' => ServiceRole::class,
            'shared_claims' => 'array',
            'logout_secret' => 'encrypted',
        ];
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('logo')
            ->singleFile()
            ->acceptsMimeTypes(['image/jpeg', 'image/png', 'image/webp']);
    }

    public function oauthClient(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'oauth_client_id');
    }

    /**
     * Stages allowed to authenticate with this client, when access_mode is 'stage'.
     */
    public function stages(): BelongsToMany
    {
        return $this->belongsToMany(
            Stage::class,
            'client_stage_access',
            'oauth_client_id',
            'stage_id',
            'oauth_client_id',
        );
    }

    /**
     * Individual users allowed to authenticate with this client, when access_mode is 'specific'.
     */
    public function allowedUsers(): BelongsToMany
    {
        return $this->belongsToMany(
            User::class,
            'user_access',
            'client_id',
            'user_id',
            'oauth_client_id',
        );
    }

    /**
     * Individual users excluded from authenticating with this client, when access_mode is 'all_except_users'.
     */
    public function excludedUsers(): BelongsToMany
    {
        return $this->belongsToMany(
            User::class,
            'client_excluded_user_access',
            'client_id',
            'user_id',
            'oauth_client_id',
        );
    }

    /**
     * Groups allowed to authenticate with this client, when access_mode is 'group'.
     */
    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(
            Group::class,
            'client_group_access',
            'oauth_client_id',
            'group_id',
            'oauth_client_id',
        );
    }

    /**
     * Services whose members may authenticate with this client, when access_mode is 'service'.
     * `service_role` then limits it to servants or students (null = either).
     */
    public function services(): BelongsToMany
    {
        return $this->belongsToMany(
            Service::class,
            'client_service_access',
            'oauth_client_id',
            'service_id',
            'oauth_client_id',
        );
    }

    /**
     * The user fields this app is sent (besides `sub`): the admin's choice, or
     * the defaults while it has never been customised. The fields it must always
     * get (UserClaim::required()) are always included, and fields no longer on
     * offer are ignored.
     *
     * @return list<string>
     */
    public function sharedClaims(): array
    {
        $chosen = array_intersect($this->shared_claims ?? [], UserClaim::values());

        return UserClaim::withRequired(array_values($chosen), (bool) $this->is_internal);
    }

    public function getAppLogoUrlAttribute(): ?string
    {
        return $this->getFirstMedia('logo')?->getUrl();
    }
}
