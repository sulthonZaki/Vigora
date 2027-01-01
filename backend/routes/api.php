<?php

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
