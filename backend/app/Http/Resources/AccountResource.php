<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AccountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'owner_id' => $this->google_id ?? 'email-'.$this->local_id,
            'email' => $this->email,
            'name' => $this->name,
            'profile' => $this->profile?->except(['id', 'user_id', 'created_at', 'updated_at']),
        ];
    }
}
