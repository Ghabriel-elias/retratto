<?php

namespace App\Support;

use App\Models\FreeGrant;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * The free photo a new account gets, once its e-mail is confirmed. It is handed out once per e-mail, once per
 * device (a random id the browser keeps) and once per IP within a window, so a script cannot farm free photos
 * by creating accounts in a row. The IP limit has a window because mobile carriers share IPs among many people.
 */
class FreePhoto
{
    public static function grant(User $user, Request $request): bool
    {
        if ($user->free_photo_at || ! $user->email_verified_at) {
            return false;
        }

        $email = self::hash($user->email);
        $ip = self::hash((string) $request->ip());
        $device = self::device($request);
        $since = now()->subDays(config('estudio.free_ip_days'));

        $used = FreeGrant::query()->where(function ($q) use ($email, $ip, $device, $since) {
            $q->where('email_hash', $email)
                ->orWhere(fn ($q) => $q->where('ip_hash', $ip)->where('created_at', '>=', $since));
            if ($device) {
                $q->orWhere('device_hash', $device);
            }
        })->exists();

        if ($used) {
            return false;
        }

        DB::transaction(function () use ($user, $email, $ip, $device) {
            $user->forceFill(['free_photo_at' => now()]);
            $user->credits += config('estudio.free_credits');
            $user->save();
            FreeGrant::create(['user_id' => $user->id, 'email_hash' => $email, 'ip_hash' => $ip, 'device_hash' => $device]);
        });

        return true;
    }

    private static function device(Request $request): ?string
    {
        $id = (string) $request->header('X-Device');

        return preg_match('/^[A-Za-z0-9-]{16,64}$/', $id) ? self::hash($id) : null;
    }

    private static function hash(string $value): string
    {
        return hash_hmac('sha256', mb_strtolower(trim($value)), (string) config('app.key'));
    }
}
