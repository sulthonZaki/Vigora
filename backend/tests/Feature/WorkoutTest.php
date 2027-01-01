<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkoutTest extends TestCase
{
    use RefreshDatabase;

    private function login(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withToken(User::factory()->create()->createToken('mobile')->plainTextToken);
    }

    private function sampleWorkout(): array
    {
        return ['title' => 'Push', 'started_at' => '2027-01-01T09:00:00.000Z', 'finished_at' => '2027-01-01T09:30:05.000Z', 'notes' => 'OK', 'sets' => [
            ['exercise_name' => 'Bench Press', 'reps' => 10, 'weight_kg' => 42.5, 'completed' => 1],
            ['exercise_name' => 'Bench Press', 'reps' => 8, 'weight_kg' => 50, 'completed' => 0],
            ['exercise_name' => 'Push-up', 'reps' => 12, 'weight_kg' => 0, 'completed' => 1],
        ]];
    }

    public function test_catalog_and_plan_lifecycle(): void
    {
        $this->getJson('/api/v1/exercises')->assertUnauthorized();
        $this->login();
        $this->getJson('/api/v1/exercises')->assertJsonCount(22, 'data');
        $this->getJson('/api/v1/exercises/push-up')->assertJsonPath('data.0.name', 'Push-up');
        $url = '/api/v1/workout-plans/plan-1';
        $body = ['title' => 'Power', 'exercises' => ['push-up', 'bench-press']];
        $this->putJson($url, ['exercises' => ['missing']] + $body)->assertUnprocessable();
        $this->putJson($url, $body)->assertNoContent();
        $this->putJson($url, ['title' => 'Power 2'] + $body)->assertNoContent();
        $this->getJson('/api/v1/workout-plans')->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'Power 2');
        $this->deleteJson($url)->assertNoContent();
        $this->assertDatabaseCount('workout_plans', 0);
    }

    public function test_complete_set_totals_and_retry(): void
    {
        $this->login();
        foreach ([1, 2] as $i) {
            $this->putJson('/api/v1/workouts/test-1', $this->sampleWorkout())->assertOk()->assertJsonPath('data.duration_seconds', 1805)
                ->assertJsonPath('data.total_sets', 2)->assertJsonPath('data.total_reps', 22)->assertJsonPath('data.volume_kg', 425);
        }
        $this->assertDatabaseCount('workouts', 1);
        $this->assertDatabaseCount('workout_exercises', 2);
        $this->assertDatabaseCount('workout_sets', 3);
        $this->getJson('/api/v1/workouts/test-1')->assertJsonPath('data.notes', 'OK');
    }

    public function test_same_identifier_is_scoped_by_owner(): void
    {
        $this->login();
        $this->putJson('/api/v1/workouts/shared', $this->sampleWorkout())->assertOk();
        $this->putJson('/api/v1/workout-plans/shared', ['title' => 'A', 'exercises' => ['curl']])->assertNoContent();
        $this->login();
        $this->getJson('/api/v1/workouts/shared')->assertNotFound();
        $this->getJson('/api/v1/workouts')->assertJsonCount(0, 'data');
        $this->deleteJson('/api/v1/workout-plans/shared')->assertNoContent();
        $this->assertDatabaseCount('workout_plans', 1);
        $this->putJson('/api/v1/workouts/shared', $this->sampleWorkout())->assertOk();
        $this->assertDatabaseCount('workouts', 2);
    }

    public function test_invalid_workout_is_not_written(): void
    {
        $this->login();
        foreach ([['reps' => 0], ['weight_kg' => -1], ['completed' => 0], ['weight_kg' => 1.234]] as $invalid) {
            $body = $this->sampleWorkout();
            $body['sets'] = [$invalid + $body['sets'][0]];
            $this->putJson('/api/v1/workouts/invalid', $body)->assertUnprocessable();
        }
        $this->assertDatabaseCount('workouts', 0);
    }
}
