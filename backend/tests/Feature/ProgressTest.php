<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProgressTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/v1/progress/';

    private const ENTRY = ['id' => 'w1', 'day' => '2027-01-01', 'logged_at' => '2027-01-01T05:00:00.000Z', 'kind' => 'weight', 'kg' => 65.2];

    private function account(?string $token = null): string
    {
        $token ??= User::factory()->create()->createToken('test')->plainTextToken;
        $this->app['auth']->forgetGuards();
        $this->withToken($token);

        return $token;
    }

    public function test_sync_retries_deletion_and_isolation(): void
    {
        $this->getJson(self::URL.'overview')->assertUnauthorized();
        $token = $this->account();
        $entries = [self::ENTRY, ['id' => 'b1', 'kind' => 'measure', 'day' => '2027-01-01', 'logged_at' => self::ENTRY['logged_at'], 'cm' => ['arms' => 30, 'waist' => 80]],
            ['id' => 'r1', 'kind' => 'record', 'exercise' => 'Squat', 'reps' => 8] + self::ENTRY];
        foreach ([1, 2] as $i) {
            $this->postJson(self::URL.'sync', compact('entries') + ['removed' => []])->assertOk()->assertJsonCount(3, 'entries');
        }
        $this->account();
        $this->getJson(self::URL.'overview')->assertJsonCount(0, 'entries');
        $this->account($token);
        $this->postJson(self::URL.'sync', ['entries' => [], 'removed' => ['w1']])->assertJsonCount(2, 'entries');
        $this->postJson(self::URL.'sync', compact('entries') + ['removed' => []])->assertJsonCount(2, 'entries')->assertJsonPath('removed.0', 'w1');
    }

    public function test_bad_values_are_rejected(): void
    {
        $this->account();
        foreach ([['kg' => -1], ['day' => '2027-02-29'], ['kind' => 'measure', 'cm' => ['waist' => -10]], ['kind' => 'record', 'reps' => 0], ['user_id' => 1]] as $change) {
            $this->postJson(self::URL.'sync', ['entries' => [$change + self::ENTRY], 'removed' => []])->assertUnprocessable();
        }
        $this->assertDatabaseCount('progress_entries', 0);
    }

    public function test_photos_are_private_and_removable(): void
    {
        Storage::fake('local');
        $owner = $this->account();
        $url = self::URL.'photos';
        $this->postJson($url, ['day' => '2027-01-01', 'photo' => UploadedFile::fake()->create('file.txt')])->assertUnprocessable();
        $id = $this->postJson($url, ['day' => '2027-01-01', 'photo' => UploadedFile::fake()->image('test.jpg')])->assertCreated()->json('id');
        $this->getJson($url)->assertJsonMissingPath('data.0.path')->assertJsonCount(1, 'data');
        $this->get($url.'/'.$id)->assertOk();
        $this->account();
        $this->getJson($url)->assertJsonCount(0, 'data');
        $this->getJson($url.'/'.$id)->assertNotFound();
        $this->deleteJson($url.'/'.$id)->assertNotFound();
        $this->account($owner);
        $this->deleteJson($url.'/'.$id)->assertNoContent();
        $this->assertEmpty(Storage::disk('local')->allFiles());
    }
}
