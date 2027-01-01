<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class WorkoutService
{
    public function save(int $user, string $id, array $input): void
    {
        $start = CarbonImmutable::parse($input['started_at']);
        $end = CarbonImmutable::parse($input['finished_at']);
        DB::transaction(function () use ($user, $id, $input, $start, $end) {
            $key = ['user_id' => $user, 'client_id' => $id];
            DB::table('workouts')->upsert([$key + [
                'title' => $input['title'], 'notes' => $input['notes'] ?? null,
                'started_at' => $start->format('Y-m-d H:i:s.v'), 'finished_at' => $end->format('Y-m-d H:i:s.v'),
                'duration_seconds' => (int) $start->diffInSeconds($end),
                'created_at' => now(), 'updated_at' => now(),
            ]], array_keys($key), ['title', 'notes', 'started_at', 'finished_at', 'duration_seconds', 'updated_at']);
            $workout = DB::table('workouts')->where($key)->value('id');
            DB::table('workout_exercises')->where('workout_id', $workout)->delete();
            foreach (collect($input['sets'])->groupBy('exercise_name') as $name => $rows) {
                $exercise = DB::table('workout_exercises')->insertGetId(['workout_id' => $workout, 'exercise_name' => $name]);
                DB::table('workout_sets')->insert($rows->values()->map(fn ($row, $index) => [
                    'workout_exercise_id' => $exercise, 'set_number' => $index + 1,
                    'reps' => $row['reps'], 'weight_kg' => $row['weight_kg'], 'completed' => $row['completed'],
                ])->all());
            }
        });
    }

    public function history(int $user, ?string $id = null)
    {
        $sessions = DB::table('workouts')->where('user_id', $user)
            ->when($id !== null, fn ($query) => $query->where('client_id', $id))
            ->orderByDesc('finished_at')->get();
        $sets = DB::table('workout_sets as s')->join('workout_exercises as e', 'e.id', '=', 's.workout_exercise_id')
            ->whereIn('e.workout_id', $sessions->pluck('id'))->orderBy('e.id')->orderBy('s.set_number')
            ->get(['e.workout_id', 'e.exercise_name', 's.set_number', 's.reps', 's.weight_kg', 's.completed'])->groupBy('workout_id');

        return $sessions->map(function ($item) use ($sets) {
            $rows = $sets->get($item->id, collect())->map(fn ($row) => [
                'exercise_name' => $row->exercise_name, 'set_number' => $row->set_number, 'reps' => (int) $row->reps,
                'weight_kg' => (float) $row->weight_kg, 'completed' => (int) $row->completed,
            ]);
            $done = $rows->where('completed', 1);

            return [
                'id' => $item->client_id, 'title' => $item->title, 'notes' => $item->notes ?? '',
                'started_at' => CarbonImmutable::parse($item->started_at, 'UTC')->format('Y-m-d\TH:i:s.v\Z'),
                'finished_at' => CarbonImmutable::parse($item->finished_at, 'UTC')->format('Y-m-d\TH:i:s.v\Z'),
                'duration_seconds' => $item->duration_seconds, 'sets' => $rows,
                'volume_kg' => round($done->sum(fn ($row) => $row['reps'] * $row['weight_kg']), 2),
                'total_reps' => $done->sum('reps'), 'total_sets' => $done->count(),
            ];
        });
    }
}
