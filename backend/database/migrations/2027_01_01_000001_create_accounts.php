<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('google_id')->nullable()->unique();
            $table->uuid('local_id')->nullable()->unique();
        });
        Schema::create('user_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('age')->nullable();
            $table->string('experience')->nullable();
            $table->double('height_cm');
            $table->double('weight_kg');
            $table->string('goal')->nullable();
            $table->string('workout_program')->nullable();
            $table->unsignedTinyInteger('workout_days')->nullable();
            $table->string('equipment')->nullable();
            foreach (['calorie', 'protein', 'carb', 'fat'] as $metric) {
                $table->double($metric.'_target')->nullable();
            }
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_profiles');
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['google_id']);
            $table->dropUnique(['local_id']);
            $table->dropColumn(['google_id', 'local_id']);
        });
    }
};
