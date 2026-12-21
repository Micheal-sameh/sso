<?php

namespace App\Models;

use App\Enums\FamilyRole;
use App\Enums\Gender;
use App\Enums\MfaMethod;
use App\Enums\UserRole;
use App\Notifications\ResetPasswordNotification;
use App\Traits\HasAuditLog;
use App\Traits\HasCreatedUpdatedBy;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Passkeys\Contracts\PasskeyUser;
use Laravel\Passkeys\PasskeyAuthenticatable;
use Laravel\Passport\HasApiTokens;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable implements HasMedia, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasAuditLog, HasCreatedUpdatedBy, HasFactory, HasRoles, InteractsWithMedia, Notifiable, PasskeyAuthenticatable, SoftDeletes;

    protected $fillable = [
        'uuid',
        'membership_code',
        'name',
        'email',
        'phone',
        'date_of_birth',
        'gender',
        'password',
        'role',
        'stage_id',
        'family_id',
        'family_role',
        'is_active',
        'requires_data_update',
        'email_verified_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'role' => UserRole::class,
            'family_role' => FamilyRole::class,
            'gender' => Gender::class,
            'is_active' => 'boolean',
            'requires_data_update' => 'boolean',
            'mfa_method' => MfaMethod::class,
            'email_verified_at' => 'datetime',
            'credentials_revoked_at' => 'datetime',
            'date_of_birth' => 'date',
            'password' => 'hashed',
        ];
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('avatar')
            ->singleFile()
            ->acceptsMimeTypes(['image/jpeg', 'image/png', 'image/webp']);
    }

    /**
     * The second factor actually in force: email only while the account has a
     * verified address to send to, otherwise the authenticator app.
     */
    public function mfaMethod(): MfaMethod
    {
        $emailUsable = $this->mfa_method === MfaMethod::Email && $this->email && $this->email_verified_at !== null;

        return $emailUsable ? MfaMethod::Email : MfaMethod::Authenticator;
    }

    public function usesEmailMfa(): bool
    {
        return $this->mfaMethod() === MfaMethod::Email;
    }

    public function mfa(): HasOne
    {
        return $this->hasOne(UserMfa::class);
    }

    public function stage(): BelongsTo
    {
        return $this->belongsTo(Stage::class);
    }

    public function family(): BelongsTo
    {
        return $this->belongsTo(Family::class);
    }

    public function tokens(): HasMany
    {
        return $this->hasMany(Token::class, 'user_id');
    }

    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class, 'user_group');
    }

    /** Services the user is in, with their role (servant or student) on the pivot. */
    public function services(): BelongsToMany
    {
        return $this->belongsToMany(Service::class, 'service_user')
            ->withPivot('role')
            ->withTimestamps();
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeByRole(Builder $query, UserRole $role): Builder
    {
        return $query->where('role', $role);
    }

    /**
     * Plain "user" accounts exist only to sign in to other apps via OAuth;
     * every other role can use this app's own dashboard.
     */
    public function canAccessDashboard(): bool
    {
        return $this->role !== UserRole::User;
    }

    /**
     * Shown by the phone/browser's passkey picker instead of an e-mail address (many
     * accounts have none). iOS/Safari show only this line, so it carries the name as
     * well as the code to tell apart several accounts on one device. Applies to
     * passkeys registered from now on; existing ones keep the label they were saved with.
     */
    public function getPasskeyUsername(): string
    {
        $code = (string) $this->membership_code;
        $name = trim((string) $this->name);

        return $name === '' ? $code : "{$name} ({$code})";
    }

    /** Where this user lands after signing in or opening "/". */
    public function homeRoute(): string
    {
        return $this->canAccessDashboard() ? 'account.my-apps' : 'welcome';
    }

    public function getAvatarUrlAttribute(): ?string
    {
        $media = $this->getFirstMedia('avatar');

        return $media?->getUrl();
    }

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new ResetPasswordNotification($token));
    }
}
