<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'package', 'credits', 'amount', 'status', 'mp_id', 'qr_code', 'qr_code_base64', 'expires_at'])]
class Payment extends Model
{
    protected function casts(): array
    {
        return [
            'credits' => 'integer',
            'amount' => 'integer',
            'expires_at' => 'datetime',
            'credited_at' => 'datetime',
            'refunded_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return array<string, mixed> */
    public function toPublicArray(): array
    {
        $open = $this->status === 'pending' && $this->expires_at?->isFuture();

        return [
            'id' => $this->id,
            'package' => $this->package,
            'credits' => $this->credits,
            'amount' => $this->amount,
            'status' => $this->status === 'pending' && ! $open ? 'expired' : $this->status,
            'qr_code' => $open ? $this->qr_code : null,
            'qr_code_base64' => $open ? $this->qr_code_base64 : null,
            'expires_at' => $this->expires_at?->toIso8601String(),
        ];
    }
}
