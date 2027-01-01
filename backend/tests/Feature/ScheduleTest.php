<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ScheduleTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/v1/workout-schedules';

    private const DAY = ['title' => 'Push', 'exercises' => ['push-up', 'bench-press'], 'reminder' => '07:30'];

    private function account(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withToken(User::factory()->create()->createToken('test')->plainTextToken);
    }

    public function test_repeat_update_rest_and_delete(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        $this->account();
        $url = self::URL.'/7';
        $this->putJson($url, self::DAY)->assertNoContent();
        $this->putJson($url, ['reminder' => '23:59'] + self::DAY)->assertNoContent();
        $this->getJson(self::URL)->assertJsonCount(1, 'data')->assertJsonPath('data.0.reminder', '23:59')->assertJsonPath('data.0.weekday', 7);
        $this->putJson($url, ['title' => null, 'exercises' => []])->assertNoContent();
        $this->getJson(self::URL)->assertJsonPath('data.0.reminder', null)->assertJsonPath('data.0.exercises', []);
        $this->deleteJson($url)->assertNoContent();
        $this->assertDatabaseCount('workout_schedules', 0);
    }

    public function test_ownership_and_validation(): void
    {
        $this->account();
        $this->putJson(self::URL.'/1', self::DAY)->assertNoContent();
        $this->account();
        $this->getJson(self::URL)->assertJsonCount(0, 'data');
        $this->deleteJson(self::URL.'/1')->assertNoContent();
        $this->putJson(self::URL.'/8', self::DAY)->assertNotFound();
        foreach ([['reminder' => '24:10'], ['exercises' => ['bad']], ['exercises' => ['curl', 'curl']], ['title' => null], ['exercises' => []], ['title' => null, 'exercises' => []]] as $invalid) {
            $this->putJson(self::URL.'/1', $invalid + self::DAY)->assertUnprocessable();
        }
        $this->assertDatabaseCount('workout_schedules',1);
    }
}
