<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.mercadopago.token' => 'TEST-token', 'services.mercadopago.webhook_secret' => 'secret']);
    }

    // What the fake Mercado Pago answers when a payment is read back.
    private string $mpStatus = 'pending';

    private ?float $mpAmount = null;

    // Http::fake keeps the first matching stub, so it is registered once and reads these properties.
    private bool $faked = false;

    private function fakeMercadoPago(string $status = 'pending', ?float $amount = null): void
    {
        $this->mpStatus = $status;
        $this->mpAmount = $amount;
        if ($this->faked) {
            return;
        }
        $this->faked = true;

        Http::fake([
            'api.mercadopago.com/v1/payments/*' => fn () => Http::response([
                'id' => 999,
                'status' => $this->mpStatus,
                'external_reference' => 'retratto-'.Payment::first()->id,
                'transaction_amount' => $this->mpAmount ?? Payment::first()->amount / 100,
            ]),
            'api.mercadopago.com/v1/payments' => Http::response([
                'id' => 999,
                'status' => 'pending',
                'point_of_interaction' => ['transaction_data' => ['qr_code' => '000201PIX', 'qr_code_base64' => 'iVBOR']],
            ], 201),
        ]);
    }

    private function verified(int $credits = 0): User
    {
        return User::factory()->create(['credits' => $credits, 'email_verified_at' => now()]);
    }

    public function test_lists_plans(): void
    {
        $this->getJson('/api/plans')
            ->assertOk()
            ->assertJsonPath('packages.0.credits', 5)
            ->assertJsonPath('packages.0.price', 1000)
            ->assertJsonPath('packages.1.credits', 10)
            ->assertJsonPath('packages.1.price', 1500)
            ->assertJsonPath('available', true);
    }

    public function test_creates_a_pix_payment(): void
    {
        $this->fakeMercadoPago();
        $user = $this->verified();

        $this->actingAs($user)->postJson('/api/payments', ['package' => 'pack-10'])
            ->assertCreated()
            ->assertJsonPath('payment.amount', 1500)
            ->assertJsonPath('payment.credits', 10)
            ->assertJsonPath('payment.status', 'pending')
            ->assertJsonPath('payment.qr_code', '000201PIX');

        Http::assertSent(fn (HttpRequest $r) => $r->url() === 'https://api.mercadopago.com/v1/payments'
            && $r['transaction_amount'] == 15
            && $r['payment_method_id'] === 'pix'
            && $r['payer']['email'] === $user->email
            && $r->hasHeader('X-Idempotency-Key'));
    }

    public function test_rejects_unknown_package(): void
    {
        $this->actingAs($this->verified())->postJson('/api/payments', ['package' => 'pack-999'])->assertStatus(422);
    }

    public function test_requires_a_confirmed_email(): void
    {
        $user = User::factory()->create(['email_verified_at' => null]);

        $this->actingAs($user)->postJson('/api/payments', ['package' => 'pack-5'])->assertForbidden();
    }

    public function test_unavailable_without_mercado_pago_token(): void
    {
        config(['services.mercadopago.token' => null]);

        $this->actingAs($this->verified())->postJson('/api/payments', ['package' => 'pack-5'])->assertStatus(503);
    }

    public function test_approved_payment_adds_credits_once(): void
    {
        $user = $this->verified(1);
        $this->fakeMercadoPago();
        $id = $this->actingAs($user)->postJson('/api/payments', ['package' => 'pack-5'])->json('payment.id');

        $this->fakeMercadoPago('approved');
        $this->actingAs($user)->getJson("/api/payments/$id")
            ->assertOk()
            ->assertJsonPath('payment.status', 'approved')
            ->assertJsonPath('user.credits', 6);

        // A webhook arriving afterwards must not add them again.
        $this->postJson('/api/webhooks/mercadopago', ['type' => 'payment', 'data' => ['id' => '999']])->assertOk();
        $this->assertSame(6, $user->fresh()->credits);
    }

    public function test_webhook_adds_credits(): void
    {
        $user = $this->verified();
        $this->fakeMercadoPago();
        $this->actingAs($user)->postJson('/api/payments', ['package' => 'pack-10']);

        $this->fakeMercadoPago('approved');
        $ts = '1700000000';
        $v1 = hash_hmac('sha256', "id:999;request-id:req-1;ts:$ts;", 'secret');
        $this->postJson('/api/webhooks/mercadopago?data.id=999&type=payment', ['type' => 'payment', 'data' => ['id' => '999']], [
            'x-signature' => "ts=$ts,v1=$v1",
            'x-request-id' => 'req-1',
        ])->assertOk();

        $this->assertSame(10, $user->fresh()->credits);
    }

    public function test_webhook_with_bad_signature_is_rejected(): void
    {
        $user = $this->verified();
        $this->fakeMercadoPago();
        $this->actingAs($user)->postJson('/api/payments', ['package' => 'pack-10']);
        $this->fakeMercadoPago('approved');

        $this->postJson('/api/webhooks/mercadopago', ['type' => 'payment', 'data' => ['id' => '999']], [
            'x-signature' => 'ts=1,v1=forged',
            'x-request-id' => 'req-1',
        ])->assertUnauthorized();

        $this->assertSame(0, $user->fresh()->credits);
    }

    public function test_wrong_amount_does_not_add_credits(): void
    {
        $user = $this->verified();
        $this->fakeMercadoPago();
        $id = $this->actingAs($user)->postJson('/api/payments', ['package' => 'pack-10'])->json('payment.id');

        $this->fakeMercadoPago('approved', 0.01);
        $this->actingAs($user)->getJson("/api/payments/$id")->assertJsonPath('user.credits', 0);
    }

    public function test_cannot_see_someone_elses_payment(): void
    {
        $this->fakeMercadoPago();
        $id = $this->actingAs($this->verified())->postJson('/api/payments', ['package' => 'pack-5'])->json('payment.id');

        $this->actingAs($this->verified())->getJson("/api/payments/$id")->assertNotFound();
    }
}
