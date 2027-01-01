<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class AccountRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->email)) {
            $this->merge(['email' => Str::lower(trim($this->email))]);
        }
    }

    public function rules(): array
    {
        if ($this->is('*/login') || ! $this->has('password')) {
            return [];
        }

        return ['password' => ['string', function ($attribute, $value, $fail) {
            if (is_string($value) && strlen($value) > 72) {
                $fail('Kata sandi melebihi batas 72 byte.');
            }
        }]];
    }
}
