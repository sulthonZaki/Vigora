<?php

namespace App\Http\Controllers;

use App\Http\Requests\DashboardRequest;
use App\Services\DashboardService;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(private DashboardService $dashboard) {}

    public function show(Request $request)
    {
        $validated = $request->validate(['day' => 'sometimes|date_format:Y-m-d']);

        return response()->json(['data' => $this->dashboard->overview($request->user(), $validated['day'] ?? now()->toDateString())]);
    }

    public function sync(DashboardRequest $request)
    {
        $this->dashboard->sync($request->user(), $request->validated());

        return $this->show($request);
    }

    public function target(Request $request)
    {
        $validated = $request->validate(['target_weight_kg' => 'present|nullable|numeric|gt:0|max:1000']);
        $profile = $request->user()->profile;
        abort_unless($profile, 409, 'Lengkapi profil terlebih dahulu.');
        $profile->target_weight_kg = $validated['target_weight_kg'];
        $profile->save();

        return response()->noContent();
    }
}
