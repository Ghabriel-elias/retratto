<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * The site-wide cap on photos generated per day, which keeps the AI bill under control. A slot is taken before a
 * photo is made and only given back when the photo could not be made, so deleting photos never frees slots.
 */
class DailyUsage
{
    /** Takes $count slots for today, in one atomic step so parallel orders cannot pass the cap together. */
    public static function reserve(int $count): bool
    {
        $day = self::day();
        DB::table('daily_usage')->insertOrIgnore(['day' => $day, 'photos' => 0]);

        return DB::table('daily_usage')
            ->where('day', $day)
            ->whereRaw('photos + ? <= ?', [$count, (int) config('estudio.daily_limit')])
            ->increment('photos', $count) > 0;
    }

    /** Gives back slots of photos that were not made. */
    public static function release(int $count): void
    {
        if ($count > 0) {
            DB::table('daily_usage')->where('day', self::day())->where('photos', '>=', $count)->decrement('photos', $count);
        }
    }

    public static function today(): int
    {
        return (int) DB::table('daily_usage')->where('day', self::day())->value('photos');
    }

    private static function day(): string
    {
        return now()->toDateString();
    }
}
