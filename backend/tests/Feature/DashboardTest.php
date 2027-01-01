<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    private function login(): void
    {
        $user = User::factory()->create();
        $user->profile()->create(['height_cm' => 170, 'weight_kg' => 75, 'workout_days' => 4, 'calorie_target' => 2000]);
        $this->app['auth']->forgetGuards();
        $this->withToken($user->createToken('test')->plainTextToken);
    }

    private function snapshot(): array
    {
        return [
            'device' => str_repeat('a', 32), 'day' => '2027-01-05',
            'activity' => [
                ['day' => '2027-01-03', 'count' => 1, 'seconds' => 1200],
                ['day' => '2027-01-04', 'count' => 2, 'seconds' => 1400],
            ],
            'recent' => ['day' => '2027-01-04', 'title' => 'Full Body', 'finished_at' => '2027-01-04T03:00:00.000Z', 'seconds' => 900],
            'nutrition' => ['calories' => 400.25, 'protein' => 40, 'carbs' => 30, 'fat' => 13, 'water_ml' => 250],
            'weight' => ['kg' => 73.5, 'day' => '2027-01-04', 'created_at' => '2027-01-04T03:00:00.000Z'],
        ];
    }

    public function test_requires_login_and_isolates_accounts(): void
    {
        $this->getJson('/api/v1/dashboard')->assertUnauthorized();
        $this->login();
        $this->putJson('/api/v1/dashboard/target', ['target_weight_kg' => 69])->assertNoContent();
        $this->putJson('/api/v1/dashboard/snapshot', $this->snapshot())->assertOk()->assertJsonPath('data.target_weight_kg', 69);
        $this->login();
        $this->getJson('/api/v1/dashboard?day=2027-01-05')->assertJsonPath('data.sessions', 0)
            ->assertJsonPath('data.weight_kg', 75)->assertJsonPath('data.target_weight_kg', null)
            ->assertJsonPath('data.recent', null)->assertJsonCount(7, 'data.week');
    }

    public function test_retries_and_week_boundary(): void
    {
        $this->login();
        foreach ([1, 2] as $i) {
            $this->putJson('/api/v1/dashboard/snapshot', $this->snapshot())->assertOk()
                ->assertJsonPath('data.week.0.day', '2027-01-04')->assertJsonPath('data.active_days', 1)
                ->assertJsonPath('data.sessions', 2)->assertJsonPath('data.weekly_seconds', 1400)
                ->assertJsonPath('data.total_seconds', 2600)->assertJsonPath('data.streak', 2)
                ->assertJsonPath('data.weight_kg', 73.5)->assertJsonPath('data.nutrition.calories', 400.25);
        }
        $this->assertDatabaseCount('dashboard_sources', 1);
        $this->getJson('/api/v1/dashboard?day=2027-01-06')->assertJsonPath('data.streak', 0)->assertJsonPath('data.nutrition.calories', 0);
        $this->putJson('/api/v1/dashboard/snapshot', ['device' => str_repeat('b', 32)] + $this->snapshot())
            ->assertJsonPath('data.sessions', 4)->assertJsonPath('data.active_days', 1)->assertJsonPath('data.nutrition.calories', 800.5);
    }

    public function test_replacement_removes_old_totals_and_invalid_input_is_rejected(): void
    {
        $this->login();
        $this->putJson('/api/v1/dashboard/snapshot', $this->snapshot())->assertOk();
        $this->putJson('/api/v1/dashboard/snapshot', ['recent' => null, 'activity' => [], 'weight' => null] + $this->snapshot())
            ->assertOk()->assertJsonPath('data.sessions', 0)->assertJsonPath('data.weight_kg', 75);
        $this->putJson('/api/v1/dashboard/target', ['target_weight_kg' => -1])->assertUnprocessable();
        $this->putJson('/api/v1/dashboard/snapshot',['day' => 'bad'] + $this->snapshot())->assertUnprocessable();
    }
}
