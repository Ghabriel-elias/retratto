<?php

namespace App\Http\Controllers;

use App\Models\Photo;
use App\Models\User;
use App\Services\GeminiImageService;
use App\Support\DailyUsage;
use App\Support\Styles;
use App\Support\UsageAlerts;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Throwable;

class PhotoController extends Controller
{
    public function styles(): JsonResponse
    {
        return response()->json(Styles::catalog());
    }

    public function index(Request $request): JsonResponse
    {
        Photo::purgeExpired();

        $photos = $request->user()->photos()->latest()->get()->map->toPublicArray();

        return response()->json(['photos' => $photos]);
    }

    public function store(Request $request, GeminiImageService $gemini): JsonResponse
    {
        $data = $request->validate([
            'selfies' => ['required', 'array', 'min:1', 'max:'.config('estudio.max_selfies')],
            'selfies.*' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'styles' => ['required', 'array', 'min:1', 'max:'.config('estudio.max_per_order')],
            'styles.*' => ['required', 'array'],
            'styles.*.occasion' => ['required', 'string', Rule::in(array_keys(config('estudio.occasions')))],
            'styles.*.background' => ['nullable', 'string'],
            'styles.*.outfit' => ['nullable', 'string'],
            'styles.*.expression' => ['nullable', 'string'],
            'consent' => ['accepted'],
        ], [
            'consent.accepted' => 'Você precisa autorizar o uso das fotos.',
            'styles.max' => 'Escolha no máximo :max fotos de uma vez.',
        ]);

        // One entry per photo; the same combination may be ordered twice to get two takes.
        $items = [];
        foreach (array_values($data['styles']) as $i => $item) {
            $items[] = Styles::resolve($item, $i);
        }

        Photo::purgeExpired();

        /** @var User $user */
        $user = $request->user();
        $count = count($items);

        if (! DailyUsage::reserve($count)) {
            UsageAlerts::blocked(DailyUsage::today());

            return response()->json(['message' => 'Limite de fotos do dia atingido. Tente amanhã.'], 429);
        }

        // Reserve the credits atomically so two parallel requests cannot spend the same balance.
        $reserved = User::whereKey($user->id)->where('credits', '>=', $count)->decrement('credits', $count);
        if (! $reserved) {
            DailyUsage::release($count);

            return response()->json(['message' => 'Créditos insuficientes.'], 402);
        }

        $created = [];
        $failed = [];
        // Anything that goes wrong from here on gives back the credits of the photos that were not made.
        try {
            $selfies = array_map(fn ($file) => [
                'mime' => $file->getMimeType(),
                'data' => $file->get(),
            ], $data['selfies']);

            $identity = config('estudio.identity_prompt');
            // Keyed "p0", "p1"... so two identical combinations stay separate requests.
            $prompts = [];
            foreach ($items as $i => $item) {
                $prompts["p$i"] = $item['prompt'].' '.$identity;
            }

            $results = $gemini->generate($selfies, $prompts);

            foreach ($items as $i => $item) {
                $image = $results["p$i"] ?? null;
                if (! $image) {
                    $failed[] = $item['label'];

                    continue;
                }
                $created[] = $user->photos()->create([
                    'style' => $item['key'],
                    'mime' => $image['mime'],
                    'image_base64' => $image['base64'],
                ]);
            }
        } catch (Throwable $e) {
            report($e);
            // As many labels as photos missing, so the screen shows the right number of failures.
            $failed = array_slice(array_column($items, 'label'), count($created));
        }

        $refund = $count - count($created);
        if ($refund > 0) {
            User::whereKey($user->id)->increment('credits', $refund);
            DailyUsage::release($refund);
        }

        if ($created) {
            UsageAlerts::afterGeneration(DailyUsage::today());
        }
        if ($gemini->lastError) {
            UsageAlerts::aiFailing($gemini->lastError['status'], $gemini->lastError['message']);
        }

        return response()->json([
            'message' => $created ? null : 'Não conseguimos gerar as fotos agora. Seus créditos foram devolvidos; tente de novo em alguns minutos.',
            'photos' => array_map(fn (Photo $p) => $p->toPublicArray(), $created),
            'failed' => $failed,
            'user' => $user->fresh()->toPublicArray(),
        ], $created ? 201 : 502);
    }

    public function image(Request $request, Photo $photo): Response
    {
        abort_unless((int) $photo->user_id === (int) $request->user()->id, 404);
        abort_if($photo->created_at->lt(now()->subHours(config('estudio.retention_hours'))), 404);

        return response(base64_decode($photo->image_base64), 200, [
            'Content-Type' => $photo->mime,
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }

    public function destroy(Request $request, Photo $photo): JsonResponse
    {
        abort_unless((int) $photo->user_id === (int) $request->user()->id, 404);
        $photo->delete();

        return response()->json(['ok' => true]);
    }

    public function destroyAccount(Request $request): JsonResponse
    {
        DB::transaction(function () use ($request) {
            $user = $request->user();
            $user->tokens()->delete();
            $user->delete();
        });

        return response()->json(['ok' => true]);
    }
}
