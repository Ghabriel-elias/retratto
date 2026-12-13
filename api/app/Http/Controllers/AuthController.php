<?php

namespace App\Http\Controllers;

use App\Mail\EmailCode;
use App\Mail\PasswordCode;
use App\Models\User;
use App\Services\GoogleTokenVerifier;
use App\Support\FreePhoto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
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
        // E-mails are stored in lower case, so "Ana@x.com" must count as taken when "ana@x.com" exists.
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
        ]);

        // No credits yet: the free photo comes when the e-mail is confirmed.
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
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

        $email = mb_strtolower($claims['email']);
        $user = User::where('google_id', $claims['sub'])->first()
            ?? User::where('email', $email)->first()
            ?? new User(['name' => $claims['name'], 'email' => $email, 'credits' => 0]);

        // An account made with this e-mail but never confirmed may not be the owner's: someone else could have
        // signed up with it. Google proves who owns the address, so that password and its sessions stop working.
        $unconfirmed = $user->exists && ! $user->email_verified_at;
        if ($unconfirmed) {
            $user->password = null;
        }

        // Google has already confirmed the e-mail, so this also counts as confirming it here.
        $user->google_id ??= $claims['sub'];
        $user->email_verified_at ??= now();
        $user->save();
        if ($unconfirmed) {
            $user->tokens()->delete();
        }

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

    // "Esqueci minha senha": e-mails a six-digit code. The answer is the same whether or not the account exists,
    // so this can't be used to find out who has an account.
    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $email = mb_strtolower($data['email']);
        $user = User::where('email', $email)->first();

        if ($user) {
            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            DB::table('password_reset_tokens')->updateOrInsert(['email' => $email], ['token' => Hash::make($code), 'created_at' => now()]);
            Cache::forget("password-attempts:$email");

            try {
                Mail::to($email)->send(new PasswordCode($code, $user->name));
            } catch (Throwable $e) {
                report($e);
            }
        }

        return response()->json(['ok' => true]);
    }

    // Checks the code, saves the new password and signs in. Every other session of the account is closed.
    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'string'],
            'password' => ['required', 'string', Password::min(8)],
        ]);
        $email = mb_strtolower($data['email']);
        $row = DB::table('password_reset_tokens')->where('email', $email)->first();
        $user = User::where('email', $email)->first();
        $attempts = "password-attempts:$email";

        if (! $row || ! $user || now()->subMinutes(self::CODE_MINUTES)->gt($row->created_at) || Cache::get($attempts, 0) >= self::CODE_ATTEMPTS) {
            throw ValidationException::withMessages(['code' => 'Esse código expirou. Peça um novo.']);
        }
        if (! Hash::check(preg_replace('/\D/', '', $data['code']), $row->token)) {
            Cache::put($attempts, Cache::get($attempts, 0) + 1, now()->addMinutes(self::CODE_MINUTES));
            throw ValidationException::withMessages(['code' => 'Código incorreto. Confira o e-mail e tente de novo.']);
        }

        DB::table('password_reset_tokens')->where('email', $email)->delete();
        Cache::forget($attempts);
        $user->tokens()->delete();
        // The code arrived in the inbox, so the e-mail is confirmed too.
        $confirming = ! $user->email_verified_at;
        $user->forceFill(['password' => $data['password'], 'email_verified_at' => $user->email_verified_at ?? now()])->save();

        return $this->tokenResponse($user, 200, $confirming ? ['free_photo' => FreePhoto::grant($user, $request)] : []);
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
