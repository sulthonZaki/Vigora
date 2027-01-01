<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class WorkoutRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title' => 'required|string|max:120',
            'started_at' => 'required|date_format:Y-m-d\TH:i:s.v\Z',
            'finished_at' => 'required|date_format:Y-m-d\TH:i:s.v\Z|after_or_equal:started_at',
            'notes' => 'nullable|string|max:5000',
            'sets' => 'required|array|list|min:1|max:300',
            'sets.*' => 'array:exercise_name,reps,weight_kg,completed',
            'sets.*.exercise_name' => 'required|string|max:100',
            'sets.*.reps' => 'required|integer|between:0,999',
            'sets.*.weight_kg' => 'required|numeric|between:0,5000|decimal:0,2',
            'sets.*.completed' => 'required|boolean',
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }
            $completed = collect($this->input('sets'))->where('completed', true);
            if ($completed->isEmpty() || $completed->contains(fn ($set) => $set['reps'] < 1)) {
                $validator->errors()->add('sets', 'Selesaikan minimal satu set dengan repetisi positif.');
            }
        }];
    }
}
