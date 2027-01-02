<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NutritionTest extends TestCase
{
    use RefreshDatabase;

    private const API = '/api/v1/';

    private const ENTRY = ['id' => 'meal1', 'category' => 'lunch', 'food_name' => 'Nasi', 'serving_label' => '100 g', 'calories' => 180, 'protein_g' => 3, 'carbs_g' => 39.8, 'fat_g' => 0.3, 'servings' => 1.5, 'logged_on' => '2025-02-01', 'created_at' => '2025-02-01T03:00:00.000Z'];

    private function login()
    {
        $user = User::factory()->create();
        $user->profile()->create(['height_cm' => 170, 'weight_kg' => 75, 'workout_days' => 4, 'calorie_target' => 2000]);
        $this->app['auth']->forgetGuards();
        $this->withToken($user->createToken('test')->plainTextToken);
    }

    public function test_catalog_and_goals()
    {
        $this->getJson(self::API.'foods')->assertUnauthorized();
        $this->login();
        $this->getJson(self::API.'foods?q=NASI')->assertOk()->assertJsonFragment(['food_name' => 'Nasi']);
        $this->getJson(self::API.'foods/921')->assertJsonPath('data.calories', 180);
        $this->getJson(self::API.'foods/999999')->assertNotFound();
        $url = self::API.'nutrition/goals';
        $this->putJson($url, ['calorie_target' => 0])->assertUnprocessable();
        $this->putJson($url, ['calorie_target' => 2150, 'protein_target' => 100, 'carb_target' => 210, 'fat_target' => 55])->assertOk();
        $this->getJson($url)->assertJsonPath('data.calorie_target', 2150);
    }

    public function test_portions_history_and_isolation()
    {
        $this->login();
        $url = self::API.'meals';
        $this->postJson($url, self::ENTRY)->assertNoContent();
        $this->getJson(self::API.'nutrition/daily?day=2025-02-01')->assertOk()->assertJsonPath('data.totals.calories', 270)->assertJsonPath('data.totals.protein', 4.5)->assertJsonPath('data.remaining', 1730);
        $this->putJson($url.'/meal1', ['servings' => 2] + self::ENTRY)->assertNoContent();
        $this->getJson($url.'?day=2025-02-02')->assertJsonCount(0, 'data');
        $this->getJson(self::API.'dashboard?day=2025-02-01')->assertJsonPath('data.nutrition.calories', 360);
        $this->login();
        $this->getJson($url)->assertJsonCount(0, 'data');
        $this->putJson($url.'/meal1', self::ENTRY)->assertNotFound();
        $this->deleteJson($url.'/meal1')->assertNoContent();
        $this->assertDatabaseCount('meals', 1);
    }

    public function test_sync_retries_validation_and_removal()
    {
        $this->login();
        $url = self::API.'nutrition/sync';
        $body = ['entries' => [self::ENTRY], 'removed' => []];
        foreach ([['category' => 'invalid'], ['servings' => 0], ['logged_on' => '2025-02-30'], ['fat_g' => -1], ['user_id' => 1]] as $invalid) {
            $this->postJson($url, ['entries' => [$invalid + self::ENTRY]] + $body)->assertUnprocessable();
        }
        foreach ([1, 2] as $i) {
            $this->postJson($url, $body)->assertNoContent();
        }
        $this->getJson(self::API.'meals')->assertJsonCount(1, 'data');
        $this->postJson($url, ['entries' => [], 'removed' => ['meal1']])->assertNoContent();
        $this->postJson($url, $body)->assertNoContent();
        $this->getJson(self::API.'meals')->assertJsonCount(0,'data');
    }
}
