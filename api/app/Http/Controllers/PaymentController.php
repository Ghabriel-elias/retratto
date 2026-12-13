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
 * Credits bought by Pix through Mercado Pago (Orders API). The purchase is saved first, Mercado Pago returns the Pix
 * code, and the credits are added once, when Mercado Pago reports the order paid (webhook or the page polling).
 * The webhook URL is set in the Mercado Pago panel: /api/webhooks/mercadopago, event "Order".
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

        $amount = number_format($plan['amount'] / 100, 2, '.', '');
        $payload = [
            'type' => 'online',
            'processing_mode' => 'automatic',
            'total_amount' => $amount,
            'external_reference' => $this->reference($payment),
            'description' => $plan['description'],
            'payer' => ['email' => $user->email, 'first_name' => strtok($user->name, ' ') ?: $user->name],
            'transactions' => ['payments' => [[
                'amount' => $amount,
                'payment_method' => ['id' => 'pix', 'type' => 'bank_transfer'],
                'expiration_time' => 'PT'.config('estudio.pix_minutes').'M',
            ]]],
        ];

        try {
            $order = $this->mp->createOrder($payload, $this->reference($payment));
        } catch (Throwable $e) {
            Log::error('Pix order failed', ['payment' => $payment->id, 'error' => $e->getMessage()]);
            $payment->update(['status' => 'failed']);

            return response()->json(['message' => 'Não deu para gerar o Pix agora. Tente de novo em instantes.'], 502);
        }

        $pix = $order['transactions']['payments'][0]['payment_method'] ?? [];
        $payment->update([
            'mp_id' => (string) $order['id'],
            'status' => self::status($order),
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
        $id = (string) ($request->query('data_id') ?? $request->input('data.id') ?? '');
        $type = $request->query('type') ?? $request->input('type');
        if ($id === '' || ($type && $type !== 'order')) {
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

    /** Reads the order from Mercado Pago and adds the credits the first time it shows up paid. */
    private function sync(Payment $payment): ?Payment
    {
        try {
            $order = $this->mp->getOrder($payment->mp_id);
        } catch (Throwable $e) {
            Log::warning('Could not read Pix order', ['payment' => $payment->id, 'error' => $e->getMessage()]);

            return null;
        }

        if (($order['external_reference'] ?? null) !== $this->reference($payment)) {
            Log::warning('Pix order reference mismatch', ['payment' => $payment->id]);

            return null;
        }

        $status = self::status($order);
        $paid = (int) round(((float) ($order['total_paid_amount'] ?? 0)) * 100);

        return DB::transaction(function () use ($payment, $status, $paid) {
            $locked = Payment::whereKey($payment->id)->lockForUpdate()->first();
            $locked->status = $status;

            if ($status === 'approved' && ! $locked->credited_at && $paid >= $locked->amount) {
                $locked->credited_at = now();
                if ($locked->user_id) {
                    User::whereKey($locked->user_id)->increment('credits', $locked->credits);
                }
            }

            // Money given back (a refund, or a chargeback through the Pix MED): the credits of this purchase leave
            // the balance too, down to zero if part of them was already spent.
            if ($status === 'refunded' && $locked->credited_at && ! $locked->refunded_at) {
                $locked->refunded_at = now();
                if ($locked->user_id) {
                    $credits = (int) $locked->credits;
                    User::whereKey($locked->user_id)->update([
                        'credits' => DB::raw("CASE WHEN credits > $credits THEN credits - $credits ELSE 0 END"),
                    ]);
                }
                Log::info('Pix refunded, credits taken back', ['payment' => $locked->id, 'user' => $locked->user_id]);
            }
            $locked->save();

            return $locked;
        });
    }

    /**
     * Our status for a Mercado Pago order: pending, approved, expired, cancelled, failed or refunded.
     *
     * @param  array<string, mixed>  $order
     */
    private static function status(array $order): string
    {
        $status = $order['status'] ?? '';
        $detail = $order['status_detail'] ?? '';

        return match (true) {
            $status === 'processed' => 'approved',
            $detail === 'expired' => 'expired',
            $status === 'canceled' => 'cancelled',
            $status === 'failed' => 'failed',
            in_array($status, ['refunded', 'charged_back'], true) => 'refunded',
            default => 'pending',
        };
    }

    private function reference(Payment $payment): string
    {
        return 'retratto-'.$payment->id;
    }
}
