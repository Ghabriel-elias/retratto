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
        // The host's load balancer terminates HTTPS; trust it so rate limits see the real client IP.
        $middleware->trustProxies(at: '*');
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
