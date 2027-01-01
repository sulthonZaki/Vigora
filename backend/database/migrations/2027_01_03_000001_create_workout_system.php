<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exercises', function (Blueprint $table) {
            $table->string('id', 80)->primary();
            $table->string('name')->unique();
            $table->string('muscle')->index();
            $table->string('equipment');
            $table->string('secondary');
            $table->string('level');
            $table->unsignedSmallInteger('sets');
            $table->unsignedSmallInteger('reps');
            $table->json('steps');
        });
        $catalog = json_decode(file_get_contents(database_path('data/exercises.json')), true, 512, JSON_THROW_ON_ERROR);
        foreach ($catalog as $row) {
            $row['steps'] = json_encode($row['steps'], JSON_THROW_ON_ERROR);
            DB::table('exercises')->insert($row);
        }
        Schema::create('workout_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('client_id', 100);
            $table->string('title');
            $table->json('exercises');
            $table->timestamps();
            $table->unique(['user_id', 'client_id']);
        });
        Schema::create('workouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('client_id', 100);
            $table->string('title');
            $table->dateTime('started_at', 3);
            $table->dateTime('finished_at', 3);
            $table->unsignedInteger('duration_seconds');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'client_id']);
            $table->index(['user_id', 'finished_at']);
        });
        Schema::create('workout_exercises', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_id')->constrained()->cascadeOnDelete();
            $table->string('exercise_name');
            $table->unique(['workout_id', 'exercise_name']);
        });
        Schema::create('workout_sets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_exercise_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('set_number');
            $table->unsignedSmallInteger('reps');
            $table->decimal('weight_kg', 8, 2);
            $table->boolean('completed');
            $table->unique(['workout_exercise_id', 'set_number']);
        });
    }

    public function down(): void
    {
        foreach (['workout_sets', 'workout_exercises', 'workouts', 'workout_plans', 'exercises'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
