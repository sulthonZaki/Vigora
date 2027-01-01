<?php

namespace App\Http\Controllers;

use App\Http\Requests\AccountRequest as Request;
use App\Http\Resources\AccountResource;
use App\Models\User;
use App\Services\AccountService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    private const PASSWORD = 'required|string|min:8|max:72|confirmed';

    public function __construct(private AccountService $accounts) {}

    private function session(User $user, int $status = 200): JsonResponse
    {
        if (! $user->local_id && ! $user->google_id) {
            $user->local_id = (string) Str::uuid();
            $user->save();
        }
        $user->tokens()->where('expires_at', '<=', now())->delete();
        $token = $user->createToken('mobile', ['*'], now()->addDays(30));

        return response()->json([
            'data' => new AccountResource($user),
            'token' => $token->plainTextToken,
            'expires_at' => $token->accessToken->expires_at,
        ], $status)->header('Cache-Control', 'no-store');
    }

    public function register(Request $request): JsonResponse
    {
        $input = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|string|email|max:254|unique:users,email',
            'password' => self::PASSWORD,
        ], ['email.unique' => 'Email sudah digunakan. Coba masuk.']);

        return $this->session(User::create($input), 201);
    }

    public function login(Request $request): JsonResponse
    {
        $input = $request->validate(['email' => 'required|string|email|max:254', 'password' => 'required|string|max:512']);
        $user = User::where('email', $input['email'])->first();
        if (! $user || ! Hash::check($input['password'], $user->password)) {
            return response()->json(['message' => 'Email atau kata sandi salah.'], 401);
        }

        return $this->session($user);
    }

    public function google(Request $request): JsonResponse
    {
        $input = $request->validate(['id_token' => 'required|string|max:8192']);

        return $this->session($this->accounts->google($input['id_token']));
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function forgot(Request $request): JsonResponse
    {
        $input = $request->validate(['email' => 'required|string|email|max:254']);
        // Google accounts authenticate exclusively with their verified subject.
        if (! User::where('email', $input['email'])->whereNotNull('google_id')->exists()) {
            Password::sendResetLink($input);
        }

        return response()->json(['message' => 'Jika email terdaftar, kode pemulihan akan dikirim.']);
    }

    public function reset(Request $request)
    {
        $input = $request->validate(['email' => 'required|string|email|max:254', 'token' => 'required|string|max:256', 'password' => self::PASSWORD, 'password_confirmation' => 'required|string']);
        $result = Password::reset($input, fn (User $user, string $password) => $this->accounts->changePassword($user, $password));
        if ($result !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['token' => 'Kode salah atau kedaluwarsa. Minta kode baru.']);
        }

        return response()->noContent();
    }

    public function change(Request $request)
    {
        $input = $request->validate(['current_password' => 'required|string', 'password' => self::PASSWORD]);
        if (! Hash::check($input['current_password'], $request->user()->password)) {
            throw ValidationException::withMessages(['current_password' => 'Kata sandi lama salah.']);
        }
        $this->accounts->changePassword($request->user(), $input['password']);

        return response()->noContent();
    }
}
