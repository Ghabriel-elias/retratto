<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PhotoController;
use Illuminate\Support\Facades\Route;

Route::get('/styles', [PhotoController::class, 'styles']);
// TEMPORARY diagnostic: which IP the app sees behind Render's proxies. Remove after checking.
Route::get('/diag-ip', fn (\Illuminate\Http\Request $r) => ['ip' => $r->ip(), 'chain' => $r->header('X-Forwarded-For'), 'hops' => count(explode(',', (string) $r->header('X-Forwarded-For')))]);
Route::get('/plans', [PaymentController::class, 'plans']);
Route::post('/webhooks/mercadopago', [PaymentController::class, 'webhook'])->middleware('throttle:120,1,webhook');

// Each throttle has its own prefix: without one, every limit of the same user or IP shares a single counter,
// so polling a payment (or a few logins) would block "Esqueci minha senha" or generating photos.
Route::middleware('throttle:10,1,auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/auth/google', [AuthController::class, 'google']);
    Route::post('/password/reset', [AuthController::class, 'resetPassword']);
});

Route::post('/password/forgot', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,10,forgot');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/email/verify', [AuthController::class, 'verifyEmail'])->middleware('throttle:10,1,verify');
    Route::post('/email/resend', [AuthController::class, 'resendCode'])->middleware('throttle:3,10,resend');
    Route::delete('/me', [PhotoController::class, 'destroyAccount']);

    Route::get('/photos', [PhotoController::class, 'index']);
    Route::post('/photos', [PhotoController::class, 'store'])->middleware('throttle:5,1,photos');
    Route::get('/photos/{photo}/image', [PhotoController::class, 'image']);
    Route::delete('/photos/{photo}', [PhotoController::class, 'destroy']);

    Route::post('/payments', [PaymentController::class, 'store'])->middleware('throttle:10,1,buy');
    Route::get('/payments/{payment}', [PaymentController::class, 'show'])->middleware('throttle:60,1,payment-status');
});
