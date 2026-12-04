<?php

namespace Database\Factories;

use App\Models\BirthdayTemplate;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<BirthdayTemplate>
 */
class BirthdayTemplateFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->words(3, true),
            'message' => 'Happy birthday, {first_name}!',
            'stage_id' => null,
            'group_id' => null,
            'gender' => null,
            'priority' => 0,
            'is_active' => true,
        ];
    }
}
