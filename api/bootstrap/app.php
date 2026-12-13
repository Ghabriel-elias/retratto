<?php

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // This app is only an API: there is no login page to send a guest to, so a request without a valid token gets
        // the JSON 401 even when it does not ask for JSON (bots, link previews), instead of a 500 looking for one.
        $middleware->redirectGuestsTo(fn () => null);

        // The host's load balancer terminates HTTPS; trust it so rate limits see the real client IP.
        // Requests arrive as visitor → Cloudflare → Render's internal proxy → app. Trusting exactly those two layers makes
        // request()->ip() the visitor's address (the free photo's one-per-network rule depends on it); with '*' only the
        // last hop was trusted and every visitor showed up as the same internal Render IP. Anything a visitor writes in
        // front of X-Forwarded-For is ignored, because the chain is read from the right up to the first untrusted hop.
        $middleware->trustProxies(at: [
            'REMOTE_ADDR', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.1', 'fc00::/7', '::1',
            // https://www.cloudflare.com/ips/
            '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18',
            '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
            '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22', '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32',
            '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // The site shows these messages as they are, so the framework's English defaults are replaced here.
        // Says how long to wait: one minute for most limits, up to ten for "reenviar código" and "esqueci minha senha".
        $exceptions->render(function (ThrottleRequestsException $e) {
            $minutes = max(1, (int) ceil(((int) ($e->getHeaders()['Retry-After'] ?? 60)) / 60));
            $wait = $minutes === 1 ? 'um minuto' : "$minutes minutos";

            return response()->json(['message' => "Muitas tentativas seguidas. Espere $wait e tente de novo."], 429, $e->getHeaders());
        });
        $exceptions->render(fn (AuthenticationException $e) => response()->json(
            ['message' => 'Sua sessão expirou. Entre de novo.'],
            401,
        ));
        $exceptions->render(function (HttpExceptionInterface $e) {
            $messages = [
                403 => 'Você não tem acesso a isso.',
                404 => 'Não encontramos o que você procurou.',
                413 => 'Os arquivos são grandes demais. Tente fotos menores.',
            ];
            $status = $e->getStatusCode();

            return isset($messages[$status]) ? response()->json(['message' => $messages[$status]], $status, $e->getHeaders()) : null;
        });
        // Unexpected failures: never show "Server Error" in English.
        $exceptions->respond(function (Response $response) {
            if ($response instanceof JsonResponse && $response->getStatusCode() >= 500 && ($response->getData(true)['message'] ?? '') === 'Server Error') {
                $response->setData(['message' => 'Algo deu errado do nosso lado. Tente de novo em instantes.']);
            }

            return $response;
        });
    })->create();
