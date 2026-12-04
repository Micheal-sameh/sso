<?php

namespace App\Models;

use Database\Factories\BirthdayTemplateFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;

class BirthdayTemplate extends Model
{
    /** @use HasFactory<BirthdayTemplateFactory> */
    use HasFactory;

    protected $fillable = [
        'name',
        'message',
        'stage_id',
        'group_id',
        'gender',
        'priority',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'stage_id' => 'integer',
            'group_id' => 'integer',
            'priority' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function stage(): BelongsTo
    {
        return $this->belongsTo(Stage::class);
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /**
     * Whether this template targets the given user. Every criterion that is set must match;
     * unset criteria match anyone. Expects the groups relation of the user to be loaded.
     */
    public function matches(User $user): bool
    {
        return ($this->stage_id === null || $this->stage_id === $user->stage_id)
            && ($this->group_id === null || $user->groups->contains('id', $this->group_id))
            && ($this->gender === null || $this->gender === $user->gender?->value);
    }

    /**
     * Pick the template that applies to a user: the highest priority among the matching ones,
     * newest first on ties. Returns null when none match.
     *
     * @param  Collection<int, BirthdayTemplate>  $templates  Active templates.
     */
    public static function bestFor(User $user, Collection $templates): ?self
    {
        return $templates
            ->filter(fn (self $template) => $template->matches($user))
            ->sortBy([['priority', 'desc'], ['id', 'desc']])
            ->first();
    }

    /**
     * Fill the {name}, {first_name} and {age} placeholders for a user.
     */
    public function render(User $user, ?int $age = null): string
    {
        return strtr($this->message, [
            '{name}' => $user->name,
            '{first_name}' => explode(' ', trim($user->name))[0],
            '{age}' => $age !== null ? (string) $age : '',
        ]);
    }
}
