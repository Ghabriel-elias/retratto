<?php

namespace App\Services;

use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class GeminiImageService
{
    private const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent';

    /**
     * Generates one image per prompt, in parallel, using the selfies as reference.
     *
     * @param  array<int, array{mime: string, data: string}>  $selfies  raw image bytes
     * @param  array<string, string>  $prompts  keyed by style
     * @return array<string, array{mime: string, base64: string}|null> null when that style failed
     */
    /** The last error Gemini itself returned (out of balance, bad key, outage), for the owner alert. */
    public ?array $lastError = null;

    public function generate(array $selfies, array $prompts): array
    {
        $this->lastError = null;
        $key = config('services.gemini.key');
        if (! $key) {
            throw new RuntimeException('GEMINI_API_KEY is not configured.');
        }

        $url = sprintf(self::ENDPOINT, config('services.gemini.model'));
        $imageParts = array_map(fn (array $s) => [
            'inline_data' => ['mime_type' => $s['mime'], 'data' => base64_encode($s['data'])],
        ], $selfies);

        $responses = Http::pool(fn (Pool $pool) => collect($prompts)->map(
            fn (string $prompt, string $style) => $pool->as($style)
                ->withHeaders(['x-goog-api-key' => $key])
                ->timeout(config('services.gemini.timeout'))
                ->post($url, [
                    'contents' => [['parts' => [...$imageParts, ['text' => $prompt]]]],
                    'generationConfig' => [
                        'responseModalities' => ['IMAGE'],
                        'imageConfig' => [
                            'aspectRatio' => '3:4',
                            'imageSize' => config('services.gemini.image_size'),
                        ],
                    ],
                ])
        )->all());

        $results = [];
        foreach (array_keys($prompts) as $style) {
            $results[$style] = $this->extractImage($style, $responses[$style] ?? null);
        }

        return $results;
    }

    /** @return array{mime: string, base64: string}|null */
    private function extractImage(string $style, mixed $response): ?array
    {
        if (! $response instanceof Response) {
            $message = $response instanceof \Throwable ? $response->getMessage() : 'no response';
            Log::warning('Gemini request failed', ['style' => $style, 'error' => $message]);
            $this->lastError = ['status' => 0, 'message' => mb_substr($message, 0, 300)];

            return null;
        }
        if ($response->failed()) {
            Log::warning('Gemini returned an error', ['style' => $style, 'status' => $response->status(), 'body' => mb_substr($response->body(), 0, 500)]);
            $this->lastError = [
                'status' => $response->status(),
                'message' => mb_substr((string) ($response->json('error.message') ?? $response->body()), 0, 300),
            ];

            return null;
        }

        foreach ($response->json('candidates.0.content.parts', []) as $part) {
            $inline = $part['inlineData'] ?? $part['inline_data'] ?? null;
            if ($inline && ! empty($inline['data'])) {
                return [
                    'mime' => $inline['mimeType'] ?? $inline['mime_type'] ?? 'image/png',
                    'base64' => $inline['data'],
                ];
            }
        }

        Log::warning('Gemini returned no image', ['style' => $style, 'finish' => $response->json('candidates.0.finishReason')]);

        return null;
    }
}
