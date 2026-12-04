<?php

namespace App\Http\Controllers;

use App\Models\Photo;
use App\Models\User;
use App\Services\GeminiImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PhotoController extends Controller
{
    public function styles(): JsonResponse
    {
        $styles = collect(config('estudio.styles'))
            ->map(fn (array $s, string $id) => ['id' => $id, 'name' => $s['name'], 'description' => $s['description']])
            ->values();

        return response()->json(['styles' => $styles]);
    }

    public function index(Request $request): JsonResponse
    {
        Photo::purgeExpired();

        $photos = $request->user()->photos()->latest()->get()->map->toPublicArray();

        return response()->json(['photos' => $photos]);
    }

    public function store(Request $request, GeminiImageService $gemini): JsonResponse
    {
        $styleIds = array_keys(config('estudio.styles'));
        $data = $request->validate([
            'selfies' => ['required', 'array', 'min:1', 'max:'.config('estudio.max_selfies')],
            'selfies.*' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'styles' => ['required', 'array', 'min:1', 'max:'.count($styleIds)],
            'styles.*' => ['required', 'string', 'distinct', Rule::in($styleIds)],
            'consent' => ['accepted'],
        ], [
            'consent.accepted' => 'Você precisa autorizar o uso das fotos.',
        ]);

        Photo::purgeExpired();

        /** @var User $user */
        $user = $request->user();
        $count = count($data['styles']);

        if (Photo::createdToday()->count() + $count > config('estudio.daily_limit')) {
            return response()->json(['message' => 'Limite de fotos do dia atingido. Tente amanhã.'], 429);
        }

        // Reserve the credits atomically so two parallel requests cannot spend the same balance.
        $reserved = User::whereKey($user->id)->where('credits', '>=', $count)->decrement('credits', $count);
        if (! $reserved) {
            return response()->json(['message' => 'Créditos insuficientes.'], 402);
        }

        $selfies = array_map(fn ($file) => [
            'mime' => $file->getMimeType(),
            'data' => $file->get(),
        ], $data['selfies']);

        $identity = config('estudio.identity_prompt');
        $prompts = collect($data['styles'])
            ->mapWithKeys(fn (string $id) => [$id => config("estudio.styles.$id.prompt").' '.$identity])
            ->all();

        $results = $gemini->generate($selfies, $prompts);

        $created = [];
        $failed = [];
        foreach ($results as $style => $image) {
            if (! $image) {
                $failed[] = $style;

                continue;
            }
            $created[] = $user->photos()->create([
                'style' => $style,
                'mime' => $image['mime'],
                'image_base64' => $image['base64'],
            ]);
        }

        if ($failed) {
            User::whereKey($user->id)->increment('credits', count($failed));
        }

        return response()->json([
            'photos' => array_map(fn (Photo $p) => $p->toPublicArray(), $created),
            'failed' => $failed,
            'user' => $user->fresh()->toPublicArray(),
        ], $created ? 201 : 502);
    }

    public function image(Request $request, Photo $photo): Response
    {
        abort_unless((int) $photo->user_id === (int) $request->user()->id, 404);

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
