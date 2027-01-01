<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ProfileRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => 'required|string|max:100',
            'height_cm' => 'required|numeric|gt:0|max:300',
            'weight_kg' => 'required|numeric|gt:0|max:1000',
            'age' => 'required|integer|between:1,120',
            'experience' => 'required|in:beginner,intermediate,advanced',
            'goal' => 'nullable|in:build_muscle,lose_weight,maintain_weight,strength,stay_fit',
            'workout_program' => 'required_with:workout_days,equipment|nullable|in:ppl,upper_lower,full_body,custom',
            'workout_days' => 'required_with:workout_program,equipment|nullable|integer|between:1,7',
            'equipment' => 'required_with:workout_days,workout_program|nullable|in:gym,home,both',
            'calorie_target' => 'required_with:protein_target,carb_target,fat_target|nullable|numeric|gt:0|max:100000',
            'protein_target' => 'required_with:calorie_target|nullable|numeric|between:0,10000',
            'carb_target' => 'required_with:calorie_target|nullable|numeric|between:0,10000',
            'fat_target' => 'required_with:calorie_target|nullable|numeric|between:0,10000',
        ];
    }
}
