<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\NutritionController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProgressController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\WorkoutController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware('throttle:60,1')->group(function () {
    Route::get('/health', function () {
        try {
            DB::select('SELECT 1');
        } catch (Throwable $error) {
            report($error);

            return response()->json(['status' => 'unavailable'], 503);
        }

        return response()->json(['status' => 'ok', 'version' => 'v1']);
    });
});

Route::prefix('v1')->group(function () {
    Route::prefix('auth')->middleware('throttle:10,1')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
        Route::post('google', [AuthController::class, 'google']);
        Route::post('forgot-password', [AuthController::class, 'forgot']);
        Route::post('reset-password', [AuthController::class, 'reset']);
    });

    Route::middleware(['auth:sanctum', 'throttle:90,1'])->group(function () {
        Route::get('exercises/{id?}', [WorkoutController::class, 'exercises']);
        Route::get('workouts/{id?}', [WorkoutController::class, 'index']);
        Route::put('workouts/{id}', [WorkoutController::class, 'store'])->where('id', '[a-zA-Z0-9_-]{1,100}');
        Route::get('workout-plans', [WorkoutController::class, 'plans']);
        Route::put('workout-plans/{id}', [WorkoutController::class, 'savePlan'])->where('id', '[a-zA-Z0-9_-]{1,100}');
        Route::delete('workout-plans/{id}', [WorkoutController::class, 'deletePlan']);
        Route::get('workout-schedules', [ScheduleController::class, 'index']);
        Route::put('workout-schedules/{day}', [ScheduleController::class, 'save'])->where('day', '[1-7]');
        Route::delete('workout-schedules/{day}', [ScheduleController::class, 'destroy'])->where('day', '[1-7]');
        Route::get('progress/overview', [ProgressController::class, 'overview']);
        Route::post('progress/sync', [ProgressController::class, 'sync']);
        Route::get('progress/photos', [ProgressController::class, 'photos']);
        Route::post('progress/photos', [ProgressController::class, 'upload'])->middleware('throttle:10,1');
        Route::get('progress/photos/{id}', [ProgressController::class, 'view'])->whereNumber('id');
        Route::delete('progress/photos/{id}', [ProgressController::class, 'remove'])->whereNumber('id');
        Route::get('foods/{id?}', [NutritionController::class, 'foods'])->whereNumber('id');
        Route::get('nutrition/daily', [NutritionController::class, 'daily']);
        Route::match(['get', 'put'], 'nutrition/goals', [NutritionController::class, 'goals']);
        Route::post('nutrition/sync', [NutritionController::class, 'sync']);
        Route::get('meals', [NutritionController::class, 'index']);
        Route::post('meals', [NutritionController::class, 'store']);
        Route::put('meals/{id}', [NutritionController::class, 'store']);
        Route::delete('meals/{id}', [NutritionController::class, 'destroy']);
        Route::get('dashboard', [DashboardController::class, 'show']);
        Route::put('dashboard/snapshot', [DashboardController::class, 'sync']);
        Route::put('dashboard/target', [DashboardController::class, 'target']);
        Route::get('auth/me', [ProfileController::class, 'show']);
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('profile', [ProfileController::class, 'show']);
        Route::put('profile', [ProfileController::class, 'update']);
        Route::put('profile/password', [AuthController::class, 'change'])->middleware('throttle:5,1');
    });
});
