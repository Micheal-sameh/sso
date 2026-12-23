<?php

namespace App\Models;

use App\Enums\ServiceRole;
use Database\Factories\ServiceFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Service extends Model
{
    /** @use HasFactory<ServiceFactory> */
    use HasFactory;

    protected $fillable = [
        'name',
        'abbreviation',
        'description',
    ];

    /**
     * Everyone in the service, with their role on the pivot.
     *
     * @return BelongsToMany<User, $this>
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'service_user')
            ->withPivot('role')
            ->withTimestamps();
    }

    /** @return BelongsToMany<User, $this> */
    public function servants(): BelongsToMany
    {
        return $this->users()->wherePivot('role', ServiceRole::Servant->value);
    }

    /** @return BelongsToMany<User, $this> */
    public function students(): BelongsToMany
    {
        return $this->users()->wherePivot('role', ServiceRole::Student->value);
    }
}
