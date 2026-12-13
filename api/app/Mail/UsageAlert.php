<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class UsageAlert extends Mailable
{
    public function __construct(
        public readonly int $used,
        public readonly int $limit,
        public readonly bool $blocked,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->blocked
            ? 'Retratto: um pedido foi barrado pelo limite do dia'
            : "Retratto: {$this->used} de {$this->limit} fotos do dia já geradas");
    }

    public function content(): Content
    {
        return new Content(text: 'mail.usage-alert-text');
    }
}
