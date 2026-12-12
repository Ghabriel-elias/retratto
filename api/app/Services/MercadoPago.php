<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/** The two Mercado Pago calls the shop needs, on the Orders API: create a Pix order and read one back. */
class MercadoPago
{
    private const API = 'https://api.mercadopago.com';

    public function configured(): bool
    {
        return (bool) config('services.mercadopago.token');
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function createOrder(array $payload, string $idempotencyKey): array
    {
        $res = $this->client()->withHeaders(['X-Idempotency-Key' => $idempotencyKey])->post('/v1/orders', $payload);
        if ($res->failed()) {
            throw new RuntimeException('Mercado Pago recusou o pagamento: '.$res->status().' '.$res->body());
        }

        return $res->json();
    }

    /** @return array<string, mixed> */
    public function getOrder(string $id): array
    {
        $res = $this->client()->get('/v1/orders/'.rawurlencode($id));
        if ($res->failed()) {
            throw new RuntimeException('Mercado Pago não encontrou o pagamento '.$id.': '.$res->status());
        }

        return $res->json();
    }

    /**
     * Checks the x-signature header of a webhook: HMAC-SHA256 of "id:{data.id};request-id:{x-request-id};ts:{ts};"
     * with the secret from the Mercado Pago panel.
     */
    public function validSignature(?string $signature, ?string $requestId, string $dataId): bool
    {
        $secret = config('services.mercadopago.webhook_secret');
        if (! $secret || ! $signature) {
            return false;
        }

        $parts = [];
        foreach (explode(',', $signature) as $piece) {
            [$k, $v] = array_pad(explode('=', trim($piece), 2), 2, '');
            $parts[$k] = $v;
        }
        if (empty($parts['ts']) || empty($parts['v1'])) {
            return false;
        }

        $manifest = 'id:'.strtolower($dataId).';';
        if ($requestId) {
            $manifest .= 'request-id:'.$requestId.';';
        }
        $manifest .= 'ts:'.$parts['ts'].';';

        return hash_equals(hash_hmac('sha256', $manifest, $secret), $parts['v1']);
    }

    private function client(): PendingRequest
    {
        return Http::baseUrl(self::API)->withToken((string) config('services.mercadopago.token'))->acceptJson()->timeout(20);
    }
}
