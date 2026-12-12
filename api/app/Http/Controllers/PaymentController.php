<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\User;
use App\Services\MercadoPago;
use App\Support\Plans;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Throwable;

/**
 * Credits bought by Pix through Mercado Pago. The order is saved first, Mercado Pago returns the Pix code, and the
 * credits are added once, when Mercado Pago reports the payment approved (webhook or the page polling).
 */
class PaymentController extends Controller
{
    public function __construct(private MercadoPago $mp) {}

    public function plans(): JsonResponse
    {
        return response()->json(Plans::catalog() + ['available' => $this->mp->configured()]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'package' => ['required', 'string', Rule::in(array_keys(config('estudio.packages')))],
        ]);

        /** @var User $user */
        $user = $request->user();
        if (! $user->email_verified_at) {
            return response()->json(['message' => 'Confirme seu e-mail antes de comprar créditos.'], 403);
        }
        if (! $this->mp->configured()) {
            return response()->json(['message' => 'A compra de créditos ainda não está disponível.'], 503);
        }

        $plan = Plans::resolve($data['package']);

        $payment = Payment::create([
            'user_id' => $user->id,
            'package' => $plan['package'],
            'credits' => $plan['credits'],
            'amount' => $plan['amount'],
            'expires_at' => now()->addMinutes(config('estudio.pix_minutes')),
        ]);

        $payload = [
            'transaction_amount' => $plan['amount'] / 100,
            'description' => $plan['description'],
            'payment_method_id' => 'pix',
            'external_reference' => $this->reference($payment),
            'date_of_expiration' => $payment->expires_at->format('Y-m-d\TH:i:s.vP'),
            'payer' => ['email' => $user->email, 'first_name' => strtok($user->name, ' ') ?: $user->name],
        ];
        $webhook = $this->webhookUrl();
        if (str_starts_with($webhook, 'https://')) {
            $payload['notification_url'] = $webhook;
        }

        try {
            $mp = $this->mp->createPayment($payload, $this->reference($payment));
        } catch (Throwable $e) {
            Log::error('Pix payment failed', ['payment' => $payment->id, 'error' => $e->getMessage()]);
            $payment->update(['status' => 'failed']);

            return response()->json(['message' => 'Não deu para gerar o Pix agora. Tente de novo em instantes.'], 502);
        }

        $pix = $mp['point_of_interaction']['transaction_data'] ?? [];
        $payment->update([
            'mp_id' => (string) $mp['id'],
            'status' => $mp['status'] ?? 'pending',
            'qr_code' => $pix['qr_code'] ?? null,
            'qr_code_base64' => $pix['qr_code_base64'] ?? null,
        ]);

        return response()->json(['payment' => $payment->toPublicArray()], 201);
    }

    /** The page polls this while the Pix code is on screen; it also asks Mercado Pago, in case a webhook was lost. */
    public function show(Request $request, Payment $payment): JsonResponse
    {
        abort_unless($payment->user_id === $request->user()->id, 404);

        if ($payment->status === 'pending' && $payment->mp_id) {
            $payment = $this->sync($payment) ?? $payment;
        }

        return response()->json(['payment' => $payment->toPublicArray(), 'user' => $request->user()->fresh()->toPublicArray()]);
    }

    public function webhook(Request $request): JsonResponse
    {
        $id = (string) ($request->input('data.id') ?? $request->query('data_id') ?? $request->query('id') ?? '');
        $type = $request->input('type') ?? $request->query('type') ?? $request->query('topic');
        if ($id === '' || ($type && $type !== 'payment')) {
            return response()->json(['ok' => true]);
        }

        // A signed notification must match. Either way the payment is read back from Mercado Pago with our own
        // token, so a forged notification cannot add credits.
        $signature = $request->header('x-signature');
        if ($signature && config('services.mercadopago.webhook_secret')
            && ! $this->mp->validSignature($signature, $request->header('x-request-id'), $id)) {
            return response()->json(['message' => 'Assinatura inválida.'], 401);
        }

        $payment = Payment::where('mp_id', $id)->first();
        if ($payment) {
            $this->sync($payment);
        }

        return response()->json(['ok' => true]);
    }

    /** Reads the payment from Mercado Pago and adds the credits the first time it shows up approved. */
    private function sync(Payment $payment): ?Payment
    {
        try {
            $mp = $this->mp->getPayment($payment->mp_id);
        } catch (Throwable $e) {
            Log::warning('Could not read Pix payment', ['payment' => $payment->id, 'error' => $e->getMessage()]);

            return null;
        }

        if (($mp['external_reference'] ?? null) !== $this->reference($payment)) {
            Log::warning('Pix payment reference mismatch', ['payment' => $payment->id]);

            return null;
        }

        $status = (string) ($mp['status'] ?? 'pending');
        $paid = (int) round(((float) ($mp['transaction_amount'] ?? 0)) * 100);

        return DB::transaction(function () use ($payment, $status, $paid) {
            $locked = Payment::whereKey($payment->id)->lockForUpdate()->first();
            $locked->status = $status;

            if ($status === 'approved' && ! $locked->credited_at && $paid === $locked->amount) {
                $locked->credited_at = now();
                if ($locked->user_id) {
                    User::whereKey($locked->user_id)->increment('credits', $locked->credits);
                }
            }
            $locked->save();

            return $locked;
        });
    }

    private function reference(Payment $payment): string
    {
        return 'retratto-'.$payment->id;
    }

    private function webhookUrl(): string
    {
        return config('services.mercadopago.webhook_url') ?: url('/api/webhooks/mercadopago');
    }
}
