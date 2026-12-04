<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_gives_token_and_free_credits(): void
    {
        config(['estudio.free_credits' => 5]);

        $res = $this->postJson('/api/register', [
            'name' => 'Ana', 'email' => 'Ana@Example.com', 'password' => 'segredo123',
        ]);

        $res->assertCreated()->assertJsonPath('user.credits', 5)->assertJsonPath('user.email', 'ana@example.com');
        $this->assertNotEmpty($res->json('token'));
    }

    public function test_login_with_wrong_password_fails(): void
    {
        User::factory()->create(['email' => 'ana@example.com', 'password' => 'segredo123']);

        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'errada'])
            ->assertStatus(422);
        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'segredo123'])
            ->assertOk()->assertJsonStructure(['token', 'user' => ['id', 'credits']]);
    }

    public function test_me_requires_token(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();

        $token = User::factory()->create()->createToken('web')->plainTextToken;
        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonStructure(['user' => ['email']]);
    }

    public function test_google_login_creates_user_once(): void
    {
        config(['services.google.client_id' => 'client-123', 'estudio.free_credits' => 3]);
        Http::fake(['oauth2.googleapis.com/*' => Http::response([
            'aud' => 'client-123', 'iss' => 'accounts.google.com', 'email_verified' => 'true',
            'exp' => (string) (time() + 600), 'sub' => 'g-1', 'email' => 'bia@gmail.com', 'name' => 'Bia',
        ])]);

        $this->postJson('/api/auth/google', ['credential' => 'x'])->assertOk()->assertJsonPath('user.credits', 3);
        $this->postJson('/api/auth/google', ['credential' => 'x'])->assertOk();

        $this->assertSame(1, User::where('email', 'bia@gmail.com')->count());
    }

    public function test_google_token_for_another_app_is_rejected(): void
    {
        config(['services.google.client_id' => 'client-123']);
        Http::fake(['oauth2.googleapis.com/*' => Http::response([
            'aud' => 'other-app', 'iss' => 'accounts.google.com', 'email_verified' => 'true',
            'exp' => (string) (time() + 600), 'sub' => 'g-1', 'email' => 'bia@gmail.com',
        ])]);

        $this->postJson('/api/auth/google', ['credential' => 'x'])->assertStatus(422);
        $this->assertSame(0, User::count());
    }
}
