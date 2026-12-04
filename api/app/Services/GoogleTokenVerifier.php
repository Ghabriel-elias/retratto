<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class GoogleTokenVerifier
{
    private const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

    /**
     * Validates a Google Identity Services ID token and returns its claims, or null when it is not valid for this app.
     *
     * @return array{sub: string, email: string, name: string}|null
     */
    public function verify(string $idToken): ?array
    {
        $clientId = config('services.google.client_id');
        if (! $clientId) {
            return null;
        }

        $response = Http::timeout(10)->get('https://oauth2.googleapis.com/tokeninfo', ['id_token' => $idToken]);
        if ($response->failed()) {
            return null;
        }

        $claims = $response->json();
        $valid = ($claims['aud'] ?? null) === $clientId
            && in_array($claims['iss'] ?? null, self::ISSUERS, true)
            && in_array($claims['email_verified'] ?? null, [true, 'true'], true)
            && (int) ($claims['exp'] ?? 0) > time()
            && ! empty($claims['sub'])
            && ! empty($claims['email']);

        if (! $valid) {
            return null;
        }

        return [
            'sub' => (string) $claims['sub'],
            'email' => mb_strtolower($claims['email']),
            'name' => $claims['name'] ?? explode('@', $claims['email'])[0],
        ];
    }
}
