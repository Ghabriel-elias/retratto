<?php

namespace App\Http\Controllers;

use App\Mail\EmailCode;
use App\Models\User;
use App\Services\GoogleTokenVerifier;
use App\Support\FreePhoto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthController extends Controller
{
    private const CODE_MINUTES = 15;

    private const CODE_ATTEMPTS = 5;

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
        ]);

        // No credits yet: the free photo comes when the e-mail is confirmed.
        $user = User::create([
            'name' => $data['name'],
            'email' => mb_strtolower($data['email']),
            'password' => $data['password'],
            'credits' => 0,
        ]);

        return $this->tokenResponse($user, 201, ['code_sent' => $this->sendCode($user)]);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', mb_strtolower($data['email']))->first();
        if (! $user || ! $user->password || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'E-mail ou senha incorretos.']);
        }

        return $this->tokenResponse($user);
    }

    public function google(Request $request, GoogleTokenVerifier $verifier): JsonResponse
    {
        $data = $request->validate(['credential' => ['required', 'string']]);

        $claims = $verifier->verify($data['credential']);
        if (! $claims) {
            throw ValidationException::withMessages(['credential' => 'Não foi possível entrar com o Google.']);
        }

        $user = User::where('google_id', $claims['sub'])->first()
            ?? User::where('email', $claims['email'])->first()
            ?? new User(['name' => $claims['name'], 'email' => $claims['email'], 'credits' => 0]);

        // Google has already confirmed the e-mail, so this also counts as confirming it here.
        $user->google_id ??= $claims['sub'];
        $user->email_verified_at ??= now();
        $user->save();

        return $this->tokenResponse($user, 200, ['free_photo' => FreePhoto::grant($user, $request)]);
    }

    public function verifyEmail(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string']]);
        $user = $request->user();

        if (! $user->email_verified_at) {
            if (! $user->email_code || $user->email_code_expires_at?->isPast() || $user->email_code_attempts >= self::CODE_ATTEMPTS) {
                throw ValidationException::withMessages(['code' => 'Esse código expirou. Peça um novo.']);
            }
            if (! Hash::check(preg_replace('/\D/', '', $data['code']), $user->email_code)) {
                $user->increment('email_code_attempts');
                throw ValidationException::withMessages(['code' => 'Código incorreto. Confira o e-mail e tente de novo.']);
            }

            $user->forceFill(['email_verified_at' => now(), 'email_code' => null, 'email_code_expires_at' => null, 'email_code_attempts' => 0])->save();
        }

        $granted = FreePhoto::grant($user, $request);

        return response()->json(['user' => $user->fresh()->toPublicArray(), 'free_photo' => $granted]);
    }

    public function resendCode(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json(['code_sent' => $user->email_verified_at ? false : $this->sendCode($user)]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()->toPublicArray()]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['ok' => true]);
    }

    // A fresh six-digit code replaces any earlier one. A mail failure doesn't block sign-up: the studio offers "send again".
    private function sendCode(User $user): bool
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $user->forceFill([
            'email_code' => Hash::make($code),
            'email_code_expires_at' => now()->addMinutes(self::CODE_MINUTES),
            'email_code_attempts' => 0,
        ])->save();

        try {
            Mail::to($user->email)->send(new EmailCode($code, $user->name));

            return true;
        } catch (Throwable $e) {
            report($e);

            return false;
        }
    }

    /** @param array<string, mixed> $extra */
    private function tokenResponse(User $user, int $status = 200, array $extra = []): JsonResponse
    {
        return response()->json([
            'token' => $user->createToken('web')->plainTextToken,
            'user' => $user->toPublicArray(),
            ...$extra,
        ], $status);
    }
}
