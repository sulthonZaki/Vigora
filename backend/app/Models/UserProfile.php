<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['age', 'experience', 'height_cm', 'weight_kg', 'goal', 'workout_program', 'workout_days', 'equipment', 'calorie_target', 'protein_target', 'carb_target', 'fat_target'])]
class UserProfile extends Model
{
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
