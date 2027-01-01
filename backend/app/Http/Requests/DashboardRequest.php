<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class DashboardRequest extends FormRequest
{
    public function rules(): array
    {
        $metric = 'required|numeric|between:0,10000000';

        return [
            'day' => 'required|date_format:Y-m-d',
            'device' => 'required|string|regex:/^[a-f0-9]{32}$/',
            'activity' => 'present|array|list|max:5000',
            'activity.*' => 'array:day,count,seconds',
            'activity.*.day' => 'required|date_format:Y-m-d|distinct|before_or_equal:day',
            'activity.*.count' => 'required|integer|between:1,1000',
            'activity.*.seconds' => 'required|integer|between:0,315360000',
            'recent' => 'required_with:activity|nullable|array:title,finished_at,seconds,day',
            'recent.title' => 'required_with:recent|string|max:120',
            'recent.finished_at' => 'required_with:recent|date_format:Y-m-d\TH:i:s.v\Z',
            'recent.day' => 'required_with:recent|date_format:Y-m-d|before_or_equal:day',
            'recent.seconds' => 'required_with:recent|integer|between:0,315360000',
            'weight' => 'nullable|array:kg,day,created_at',
            'weight.kg' => 'required_with:weight|numeric|gt:0|max:1000',
            'weight.day' => 'required_with:weight|date_format:Y-m-d|before_or_equal:day',
            'weight.created_at' => 'required_with:weight|date_format:Y-m-d\TH:i:s.v\Z',
            'nutrition' => 'required|array:calories,protein,carbs,fat,water_ml',
            'nutrition.calories' => $metric,
            'nutrition.protein' => $metric,
            'nutrition.carbs' => $metric,
            'nutrition.fat' => $metric,
            'nutrition.water_ml' => 'required|integer|between:0,10000000',
        ];
    }
}
