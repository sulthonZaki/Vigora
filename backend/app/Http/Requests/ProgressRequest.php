<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProgressRequest extends FormRequest
{
    public function rules(): array
    {
        $base = ['id' => 'required|regex:/^[a-zA-Z0-9_-]{1,100}$/', 'day' => 'required|date_format:Y-m-d', 'logged_at' => 'required|date_format:Y-m-d\TH:i:s.v\Z'];
        $rules = ['entries' => 'present|array|list|max:100', 'removed' => 'present|array|list|max:100', 'removed.*' => 'string|regex:/^[a-zA-Z0-9_-]{1,100}$/'];
        $entries = $this->input('entries');
        if (! is_array($entries) || count($entries) > 100 || ! array_is_list($entries)) {
            return $rules;
        }
        foreach ($entries as $index => $row) {
            $prefix = "entries.$index";
            $fields = $base + ['kind' => ['required', Rule::in(['weight', 'record', 'measure'])]];
            $kind = $row['kind'] ?? null;
            if ($kind === 'weight') {
                $fields['kg'] = 'required|numeric|gt:0|max:1000';
            }
            if ($kind === 'record') {
                $fields += ['kg' => 'required|numeric|between:0,5000', 'exercise' => 'required|string|max:120', 'reps' => 'required|integer|between:1,9999'];
            }
            if ($kind === 'measure') {
                $fields['cm'] = 'required|array:chest,waist,hips,arms,thighs,calves|min:1';
                $rules[$prefix.'.cm.*'] = 'required|numeric|gt:0|max:500';
            }
            $rules[$prefix] = 'required|array:'.implode(',', array_keys($fields));
            foreach ($fields as $key => $rule) {
                $rules[$prefix.'.'.$key] = $rule;
            }
        }

        return $rules;
    }
}
