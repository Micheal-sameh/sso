<?php

namespace App\Http\Requests;

use App\Enums\ServiceRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ServiceRoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'role' => ['required', Rule::enum(ServiceRole::class)],
        ];
    }
}
