<?php

namespace App\Support;

use App\Mail\UsageAlert;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Throwable;

/**
 * E-mails the owner when the daily generation limit is close (80%) or already turning orders away,
 * at most once a day for each case, so the limit can be raised before buyers hit it.
 */
class UsageAlerts
{
    public static function afterGeneration(int $usedToday): void
    {
        $limit = (int) config('estudio.daily_limit');
        if ($limit > 0 && $usedToday >= (int) ceil($limit * 0.8)) {
            self::send('near', $usedToday, $limit, false);
        }
    }

    public static function blocked(int $usedToday): void
    {
        self::send('blocked', $usedToday, (int) config('estudio.daily_limit'), true);
    }

    private static function send(string $kind, int $used, int $limit, bool $blocked): void
    {
        $to = config('estudio.alert_email');
        if (! $to || ! Cache::add("usage-alert:$kind:".now()->toDateString(), true, now()->endOfDay())) {
            return;
        }

        try {
            Mail::to($to)->send(new UsageAlert($used, $limit, $blocked));
        } catch (Throwable $e) {
            // A failed alert must never break the photo order.
            report($e);
        }
    }
}
