<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\Stage;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'uuid' => Str::uuid()->toString(),
            'membership_code' => Str::upper(fake()->unique()->bothify('???-####')),
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
            'role' => UserRole::User,
            'stage_id' => fn () => Stage::query()->inRandomOrder()->value('id'),
            'is_active' => true,
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    /**
     * Give the user a role, setting both the role column and the matching
     * spatie role (which carries the admin-panel permissions). The spatie
     * roles must exist, e.g. via RolesAndPermissionsSeeder.
     */
    public function role(UserRole $role): static
    {
        return $this->state(fn (array $attributes) => ['role' => $role])
            ->afterCreating(function (User $user) use ($role): void {
                if ($role !== UserRole::User) {
                    $user->assignRole($role->value);
                }
            });
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => ['is_active' => false]);
    }
}
