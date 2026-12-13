<?php

namespace App\Support;

use App\Mail\AiAlert;
use App\Mail\UsageAlert;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Throwable;

/**
 * E-mails the owner, at most once a day for each case: when the daily generation limit is close (80%) or already
 * turning orders away, and when Gemini itself refuses (usually the prepaid balance ran out).
 */
class UsageAlerts
{
    public static function afterGeneration(int $usedToday): void
    {
        $limit = (int) config('estudio.daily_limit');
        if ($limit > 0 && $usedToday >= (int) ceil($limit * 0.8)) {
            self::send('near', new UsageAlert($usedToday, $limit, false));
        }
    }

    public static function blocked(int $usedToday): void
    {
        self::send('blocked', new UsageAlert($usedToday, (int) config('estudio.daily_limit'), true));
    }

    public static function aiFailing(int $status, string $message): void
    {
        self::send('ai', new AiAlert($status, $message));
    }

    private static function send(string $kind, Mailable $mail): void
    {
        $to = config('estudio.alert_email');
        if (! $to || ! Cache::add("usage-alert:$kind:".now()->toDateString(), true, now()->endOfDay())) {
            return;
        }

        try {
            Mail::to($to)->send($mail);
        } catch (Throwable $e) {
            // A failed alert must never break the photo order.
            report($e);
        }
    }
}
