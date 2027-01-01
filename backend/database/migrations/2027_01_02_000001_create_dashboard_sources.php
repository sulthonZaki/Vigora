<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_profiles', function (Blueprint $table) {
            $table->double('target_weight_kg')->nullable();
        });
        Schema::create('dashboard_sources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->char('device', 32);
            $table->json('summary');
            $table->timestamps();
            $table->unique(['user_id', 'device']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dashboard_sources');
        Schema::table('user_profiles', fn (Blueprint $table) => $table->dropColumn('target_weight_kg'));
    }
};
