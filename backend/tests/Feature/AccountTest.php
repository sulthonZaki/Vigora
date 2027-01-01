<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\RecoveryCode;
use Google\Auth\AccessToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    private const LOGIN = ['email' => 'alex@example.org', 'password' => 'fitness-test'];

    private const REGISTER = self::LOGIN + ['name' => 'Alex', 'password_confirmation' => 'fitness-test'];

    private const PROFILE = ['name' => 'Ari', 'age' => 24, 'height_cm' => 175, 'weight_kg' => 68.5, 'experience' => 'intermediate', 'goal' => 'strength', 'workout_days' => 4, 'workout_program' => 'ppl', 'equipment' => 'gym', 'calorie_target' => 2300, 'protein_target' => 120, 'carb_target' => 200, 'fat_target' => 65];

    public function test_register_login_logout_and_revocation(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
        $token = $this->postJson('/api/v1/auth/register', self::REGISTER)->assertCreated()->assertJsonMissingPath('data.password')->json('token');
        $this->postJson('/api/v1/auth/register', self::REGISTER)->assertUnprocessable();
        $this->postJson('/api/v1/auth/login', ['password' => 'wrong'] + self::LOGIN)->assertUnauthorized();
        $other = $this->postJson('/api/v1/auth/login', self::LOGIN)->assertOk()->json('token');
        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->withToken($other)->getJson('/api/v1/auth/me')->assertOk();
    }

    public function test_only_owner_can_write_and_reload_profile(): void
    {
        $other = User::factory()->create();
        $token = $this->postJson('/api/v1/auth/register', self::REGISTER)->json('token');
        $this->withToken($token)->putJson('/api/v1/profile', ['age' => 0] + self::PROFILE)->assertUnprocessable();
        $this->putJson('/api/v1/profile', ['user_id' => $other->id] + self::PROFILE)->assertOk()->assertJsonPath('data.profile.goal', 'strength');
        $this->getJson('/api/v1/auth/me')->assertJsonPath('data.profile.workout_days', 4);
        $this->assertNull($other->profile);
        $this->app['auth']->forgetGuards();
        $this->withToken($other->createToken('test')->plainTextToken)->getJson('/api/v1/profile')->assertJsonPath('data.profile', null);
    }

    public function test_recovery_code_is_single_use_and_revokes_sessions(): void
    {
        Notification::fake();
        $this->postJson('/api/v1/auth/register', self::REGISTER)->assertCreated();
        $this->postJson('/api/v1/auth/forgot-password', ['email' => self::LOGIN['email']])->assertOk();
        $code = Notification::sent(User::first(), RecoveryCode::class)->first()->token;
        $reset = ['token' => $code, 'email' => self::LOGIN['email'], 'password' => 'fresh-pass', 'password_confirmation' => 'fresh-pass'];
        $this->postJson('/api/v1/auth/reset-password', $reset)->assertNoContent();
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->postJson('/api/v1/auth/reset-password', $reset)->assertUnprocessable();
        $this->postJson('/api/v1/auth/login', self::LOGIN)->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', $reset)->assertOk();
    }

    public function test_change_password_requires_old_password(): void
    {
        $token = $this->postJson('/api/v1/auth/register', self::REGISTER)->json('token');
        $change = ['password' => 'fresh-pass', 'password_confirmation' => 'fresh-pass', 'current_password' => 'fitness-test'];
        $this->withToken($token)->putJson('/api/v1/profile/password', ['current_password' => 'wrong'] + $change)->assertUnprocessable();
        $this->putJson('/api/v1/profile/password', $change)->assertNoContent();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_expired_token_and_invalid_onboarding_are_rejected(): void
    {
        $user = User::factory()->create();
        $expired = $user->createToken('old', ['*'], now()->subMinute())->plainTextToken;
        $this->withToken($expired)->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->withToken($user->createToken('new')->plainTextToken);
        $this->putJson('/api/v1/profile', ['goal' => 'invalid', 'workout_days' => 8, 'experience' => 'unknown'] + self::PROFILE)
            ->assertJsonValidationErrors(['goal', 'workout_days', 'experience']);
        $this->assertDatabaseCount('user_profiles', 0);
    }

    public function test_google_identity_and_email_conflict(): void
    {
        Notification::fake();
        config(['services.google.client_id' => 'client']);
        $valid = ['iss' => 'accounts.google.com', 'sub' => '123', 'aud' => 'client', 'exp' => time() + 300, 'email_verified' => true, 'email' => 'account@example.org'];
        $this->mock(AccessToken::class)->shouldReceive('verify')->andReturn(false, ['aud' => 'wrong'] + $valid, ['email_verified' => false] + $valid, $valid, $valid, ['sub' => 'other'] + $valid);
        foreach ([422, 422, 422, 200, 200, 422] as $status) {
            $response = $this->postJson('/api/v1/auth/google', ['id_token' => 'test'])->assertStatus($status);
            if ($status === 200) {
                $response->assertJsonPath('data.owner_id', '123');
            }
        }
        $this->assertDatabaseCount('users', 1);
        $this->postJson('/api/v1/auth/forgot-password',['email' => $valid['email']])->assertOk();
        Notification::assertNothingSent();
    }
}
