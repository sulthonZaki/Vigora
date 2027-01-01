<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ScheduleController extends Controller
{
    public function index(Request $request)
    {
        $rows = DB::table('workout_schedules')->where('user_id', $request->user()->id)->orderBy('weekday')
            ->get(['weekday', 'title', 'exercises', 'reminder']);

        return ['data' => $rows->map(function ($row) {
            $row->exercises = json_decode($row->exercises, true);

            return $row;
        })];
    }

    public function save(Request $request, int $day)
    {
        $data = $request->validate([
            'title' => 'present|nullable|string|max:120|required_with:exercises',
            'exercises' => 'present|array|list|max:50|required_with:title',
            'exercises.*' => 'string|distinct|exists:exercises,id',
            'reminder' => 'nullable|date_format:H:i|prohibited_if:title,null',
        ]);
        if (! $data['exercises'] && ($data['title'] !== null || isset($data['reminder']))) {
            return response()->json(['message' => 'Hari istirahat tidak boleh memiliki sesi atau pengingat.'], 422);
        }
        DB::table('workout_schedules')->upsert([[
            'user_id' => $request->user()->id, 'weekday' => $day, 'title' => $data['title'],
            'exercises' => json_encode($data['exercises'], JSON_THROW_ON_ERROR), 'reminder' => $data['reminder'] ?? null,
            'created_at' => now(), 'updated_at' => now(),
        ]], ['user_id', 'weekday'], ['title', 'exercises', 'reminder', 'updated_at']);

        return response()->noContent();
    }

    public function destroy(Request $request, int $day)
    {
        DB::table('workout_schedules')->where('user_id', $request->user()->id)->where('weekday', $day)->delete();

        return response()->noContent();
    }
}
