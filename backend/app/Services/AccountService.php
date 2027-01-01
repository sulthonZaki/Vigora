<?php

namespace App\Services;

use App\Models\User;
use Google\Auth\AccessToken;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AccountService
{
    public function google(string $token): User
    {
        $client = config('services.google.client_id');
        abort_unless($client, 503, 'Google belum dikonfigurasi.');
        try {
            $claims = app(AccessToken::class)->verify($token, ['audience' => $client]);
        } catch (\UnexpectedValueException|\InvalidArgumentException $e) {
            $claims = false;
        } catch (\Throwable $e) {
            report($e);
            abort(503, 'Verifikasi Google sementara tidak tersedia.');
        }

        if (! $claims || ($claims['aud'] ?? null) !== $client ||
            ! in_array($claims['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true) ||
            ($claims['exp'] ?? 0) <= time() || ($claims['email_verified'] ?? false) !== true ||
            empty($claims['sub']) || ! filter_var($claims['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
            throw ValidationException::withMessages(['id_token' => 'Identitas Google tidak valid. Masuk kembali.']);
        }
        $email = Str::lower($claims['email']);

        return DB::transaction(function () use ($claims, $email) {
            $user = User::where('google_id', $claims['sub'])->first();
            if ($user) {
                return $user;
            }
            if (User::where('email', $email)->exists()) {
                throw ValidationException::withMessages(['email' => 'Email sudah terdaftar. Masuk dengan kata sandi.']);
            }
            $user = new User(['name' => Str::limit($claims['name'] ?? $email, 100, ''), 'email' => $email, 'password' => Str::random(64)]);
            $user->google_id = $claims['sub'];
            $user->email_verified_at = now();
            $user->save();

            return $user;
        });
    }

    public function changePassword(User $user, string $password): void
    {
        DB::transaction(function () use ($user, $password) {
            $user->password = $password;
            $user->setRememberToken(Str::random(60));
            $user->save();
            $user->tokens()->delete();
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
        });
    }
}
