<?php

namespace Tests\Feature;

use App\Mail\EmailCode;
use App\Mail\PasswordCode;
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

    public function test_forgot_password_sends_a_code_and_the_code_sets_a_new_password(): void
    {
        Mail::fake();
        $user = User::factory()->create(['email' => 'ana@example.com', 'password' => 'antiga123']);
        $old = $user->createToken('web')->plainTextToken;

        $this->postJson('/api/password/forgot', ['email' => 'ANA@example.com'])->assertOk();
        $code = null;
        Mail::assertSent(PasswordCode::class, function (PasswordCode $m) use (&$code) {
            $code = $m->code;

            return $m->hasTo('ana@example.com');
        });

        $wrong = $code === '111111' ? '222222' : '111111';
        $this->postJson('/api/password/reset', ['email' => 'ana@example.com', 'code' => $wrong, 'password' => 'nova12345'])
            ->assertStatus(422)->assertJsonPath('errors.code.0', 'Código incorreto. Confira o e-mail e tente de novo.');
        $this->postJson('/api/password/reset', ['email' => 'ana@example.com', 'code' => $code, 'password' => 'nova12345'])
            ->assertOk()->assertJsonStructure(['token', 'user' => ['email']]);

        // The old password and the old sessions stop working; the code can't be used twice.
        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'antiga123'])->assertStatus(422);
        $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'nova12345'])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($old)->getJson('/api/me')->assertUnauthorized();
        $this->postJson('/api/password/reset', ['email' => 'ana@example.com', 'code' => $code, 'password' => 'outra1234'])->assertStatus(422);
    }

    public function test_forgot_password_does_not_reveal_whether_the_account_exists(): void
    {
        Mail::fake();

        $this->postJson('/api/password/forgot', ['email' => 'ninguem@example.com'])->assertOk()->assertJsonPath('ok', true);
        Mail::assertNothingSent();
    }

    public function test_reset_codes_stop_after_five_wrong_tries(): void
    {
        Mail::fake();
        User::factory()->create(['email' => 'ana@example.com']);
        $this->postJson('/api/password/forgot', ['email' => 'ana@example.com']);
        $code = null;
        Mail::assertSent(PasswordCode::class, function (PasswordCode $m) use (&$code) {
            $code = $m->code;

            return true;
        });
        $wrong = $code === '111111' ? '222222' : '111111';

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/password/reset', ['email' => 'ana@example.com', 'code' => $wrong, 'password' => 'nova12345'])->assertStatus(422);
        }
        $this->postJson('/api/password/reset', ['email' => 'ana@example.com', 'code' => $code, 'password' => 'nova12345'])
            ->assertStatus(422)->assertJsonPath('errors.code.0', 'Esse código expirou. Peça um novo.');
    }

    public function test_register_rejects_an_email_taken_in_another_case(): void
    {
        Mail::fake();
        User::factory()->create(['email' => 'ana@example.com']);

        $this->postJson('/api/register', ['name' => 'Ana', 'email' => ' Ana@EXAMPLE.com ', 'password' => 'segredo123'])
            ->assertStatus(422)->assertJsonPath('errors.email.0', 'Já existe uma conta com este e-mail.');
    }

    public function test_limits_of_different_routes_do_not_share_one_counter(): void
    {
        Mail::fake();
        User::factory()->create(['email' => 'ana@example.com', 'password' => 'segredo123']);

        // A few wrong passwords must not block "Esqueci minha senha" (its own limit is 3 per 10 minutes).
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', ['email' => 'ana@example.com', 'password' => 'errada000'])->assertStatus(422);
        }
        $this->postJson('/api/password/forgot', ['email' => 'ana@example.com'])->assertOk();
    }

    public function test_google_shuts_out_whoever_signed_up_with_the_email_without_confirming_it(): void
    {
        Mail::fake();
        config(['services.google.client_id' => 'client-123']);
        $squatter = $this->postJson('/api/register', ['name' => 'Outro', 'email' => 'bia@gmail.com', 'password' => 'segredo123'])->json('token');
        Http::fake(['oauth2.googleapis.com/*' => Http::response([
            'aud' => 'client-123', 'iss' => 'accounts.google.com', 'email_verified' => 'true',
            'exp' => (string) (time() + 600), 'sub' => 'g-1', 'email' => 'Bia@gmail.com', 'name' => 'Bia',
        ])]);

        $this->postJson('/api/auth/google', ['credential' => 'x'])->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($squatter)->getJson('/api/me')->assertUnauthorized();
        $this->postJson('/api/login', ['email' => 'bia@gmail.com', 'password' => 'segredo123'])->assertStatus(422);
        $this->assertSame(1, User::count());
    }
}
