<?php

namespace App\Http\Controllers;

use App\Http\Requests\WorkoutRequest;
use App\Services\WorkoutService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WorkoutController extends Controller
{
    public function __construct(private WorkoutService $workouts) {}

    public function exercises(Request $request, ?string $id = null)
    {
        $rows = DB::table('exercises')->when($id !== null, fn ($query) => $query->where('id', $id))->orderBy('name')->get();
        if ($id !== null) {
            abort_if($rows->isEmpty(), 404);
        }

        return ['data' => $rows->map(function ($row) {
            $row->steps = json_decode($row->steps, true);

            return $row;
        })];
    }

    public function index(Request $request, ?string $id = null)
    {
        $data = $this->workouts->history($request->user()->id, $id);
        if ($id !== null) {
            abort_if($data->isEmpty(), 404);
        }

        return ['data' => $id === null ? $data : $data->first()];
    }

    public function store(WorkoutRequest $request, string $id)
    {
        $this->workouts->save($request->user()->id, $id, $request->validated());

        return $this->index($request, $id);
    }

    public function plans(Request $request)
    {
        $plans = DB::table('workout_plans')->where('user_id', $request->user()->id)->orderByDesc('updated_at')->get();

        return ['data' => $plans->map(fn ($row) => ['id' => $row->client_id, 'title' => $row->title, 'exercises' => json_decode($row->exercises, true)])];
    }

    public function savePlan(Request $request, string $id)
    {
        $input = $request->validate(['title' => 'required|string|max:80', 'exercises' => 'required|array|list|min:1|max:50',
            'exercises.*' => 'required|string|distinct|exists:exercises,id']);
        DB::table('workout_plans')->upsert([[
            'user_id' => $request->user()->id, 'client_id' => $id, 'title' => $input['title'],
            'exercises' => json_encode($input['exercises'], JSON_THROW_ON_ERROR),
            'updated_at' => now(), 'created_at' => now(),
        ]], ['user_id', 'client_id'], ['title', 'exercises', 'updated_at']);

        return response()->noContent();
    }

    public function deletePlan(Request $request, string $id)
    {
        DB::table('workout_plans')->where('user_id', $request->user()->id)->where('client_id', $id)->delete();

        return response()->noContent();
    }
}
