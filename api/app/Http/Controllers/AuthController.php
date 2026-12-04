<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\GoogleTokenVerifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => mb_strtolower($data['email']),
            'password' => $data['password'],
            'credits' => config('estudio.free_credits'),
        ]);

        return $this->tokenResponse($user, 201);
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
            ?? User::where('email', $claims['email'])->first();

        if ($user) {
            $user->google_id ??= $claims['sub'];
            $user->email_verified_at ??= now();
            $user->save();
        } else {
            $user = User::create([
                'name' => $claims['name'],
                'email' => $claims['email'],
                'google_id' => $claims['sub'],
                'credits' => config('estudio.free_credits'),
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        return $this->tokenResponse($user);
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

    private function tokenResponse(User $user, int $status = 200): JsonResponse
    {
        return response()->json([
            'token' => $user->createToken('web')->plainTextToken,
            'user' => $user->toPublicArray(),
        ], $status);
    }
}
