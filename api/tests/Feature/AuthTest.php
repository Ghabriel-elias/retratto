<?php

namespace Tests\Feature;

use App\Mail\EmailCode;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_sends_a_code_and_gives_no_credit_yet(): void
    {
        Mail::fake();

        $res = $this->postJson('/api/register', [
            'name' => 'Ana', 'email' => 'Ana@Example.com', 'password' => 'segredo123',
        ]);

        $res->assertCreated()->assertJsonPath('user.credits', 0)->assertJsonPath('user.email_verified', false)
            ->assertJsonPath('user.email', 'ana@example.com')->assertJsonPath('code_sent', true);
        $this->assertNotEmpty($res->json('token'));
        Mail::assertSent(EmailCode::class, fn (EmailCode $m) => $m->hasTo('ana@example.com') && preg_match('/^\d{6}$/', $m->code));
    }

    public function test_confirming_the_email_gives_one_free_photo(): void
    {
        [$token, $code] = $this->signUp('ana@example.com', 'device-aaaaaaaaaaaa');

        $this->withToken($token)->postJson('/api/email/verify', ['code' => $code], ['X-Device' => 'device-aaaaaaaaaaaa'])
            ->assertOk()->assertJsonPath('free_photo', true)->assertJsonPath('user.credits', 1)->assertJsonPath('user.email_verified', true);

        // Confirming again does not add another one.
        $this->withToken($token)->postJson('/api/email/verify', ['code' => $code])->assertOk()->assertJsonPath('user.credits', 1);
    }

    public function test_wrong_codes_are_limited(): void
    {
        [$token, $code] = $this->signUp('ana@example.com', 'device-aaaaaaaaaaaa');
        $wrong = $code === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 5; $i++) {
            $this->withToken($token)->postJson('/api/email/verify', ['code' => $wrong])->assertStatus(422);
        }
        // After five misses even the right code is refused until a new one is sent.
        $this->withToken($token)->postJson('/api/email/verify', ['code' => $code])->assertStatus(422)
            ->assertJsonPath('errors.code.0', 'Esse código expirou. Peça um novo.');
    }

    public function test_free_photo_is_once_per_device(): void
    {
        $this->confirm('ana@example.com', 'device-aaaaaaaaaaaa', '10.0.0.1')->assertJsonPath('free_photo', true);
        $this->confirm('bia@example.com', 'device-aaaaaaaaaaaa', '10.0.0.2')->assertJsonPath('free_photo', false)->assertJsonPath('user.credits', 0);
    }

    public function test_free_photo_is_once_per_ip_within_the_window(): void
    {
        $this->confirm('ana@example.com', 'device-aaaaaaaaaaaa', '10.0.0.1')->assertJsonPath('free_photo', true);
        $this->confirm('bia@example.com', 'device-bbbbbbbbbbbb', '10.0.0.1')->assertJsonPath('free_photo', false);

        $this->travel(31)->days();
        $this->confirm('caio@example.com', 'device-cccccccccccc', '10.0.0.1')->assertJsonPath('free_photo', true);
    }

    public function test_deleting_the_account_does_not_earn_another_free_photo(): void
    {
        $this->confirm('ana@example.com', 'device-aaaaaaaaaaaa', '10.0.0.1');
        User::where('email', 'ana@example.com')->first()->delete();

        $this->travel(31)->days();
        $this->confirm('ana@example.com', 'device-dddddddddddd', '10.0.0.9')->assertJsonPath('free_photo', false);
    }

    /** @return array{0: string, 1: string} */
    private function signUp(string $email, string $device, string $ip = '10.0.0.1'): array
    {
        Mail::fake();
        $token = $this->withServerVariables(['REMOTE_ADDR' => $ip])
            ->postJson('/api/register', ['name' => 'Teste', 'email' => $email, 'password' => 'segredo123'], ['X-Device' => $device])
            ->assertCreated()->json('token');
        $code = null;
        Mail::assertSent(EmailCode::class, function (EmailCode $m) use ($email, &$code) {
            if ($m->hasTo($email)) {
                $code = $m->code;
            }

            return true;
        });

        return [$token, $code];
    }

    private function confirm(string $email, string $device, string $ip): TestResponse
    {
        [$token, $code] = $this->signUp($email, $device, $ip);
        $this->app['auth']->forgetGuards();

        $res = $this->withServerVariables(['REMOTE_ADDR' => $ip])->withToken($token)
            ->postJson('/api/email/verify', ['code' => $code], ['X-Device' => $device])->assertOk();

        return $res;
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

        $this->postJson('/api/auth/google', ['credential' => 'x'])->assertOk()
            ->assertJsonPath('user.credits', 3)->assertJsonPath('user.email_verified', true)->assertJsonPath('free_photo', true);
        $this->postJson('/api/auth/google', ['credential' => 'x'])->assertOk()->assertJsonPath('user.credits', 3);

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
