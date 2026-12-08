<?php

namespace App\Models;

use App\Support\Styles;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'style', 'mime', 'image_base64'])]
#[Hidden(['image_base64'])]
class Photo extends Model
{
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Deletes every photo older than the retention window. */
    public static function purgeExpired(): void
    {
        static::query()
            ->where('created_at', '<', now()->subHours(config('estudio.retention_hours')))
            ->delete();
    }

    public function scopeCreatedToday(Builder $query): Builder
    {
        return $query->where('created_at', '>=', now()->startOfDay());
    }

    /** @return array<string, mixed> */
    public function toPublicArray(): array
    {
        return [
            'id' => $this->id,
            // The occasion id (linkedin, 3x4...) and a readable name of the whole combination.
            'style' => explode(':', $this->style)[0],
            'label' => Styles::labelFor($this->style),
            'created_at' => $this->created_at?->toIso8601String(),
            'expires_at' => $this->created_at?->addHours(config('estudio.retention_hours'))->toIso8601String(),
        ];
    }
}
