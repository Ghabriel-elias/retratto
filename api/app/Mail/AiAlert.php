<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class AiAlert extends Mailable
{
    public function __construct(public readonly int $status, public readonly string $detail) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Retratto: o Gemini está recusando as fotos');
    }

    public function content(): Content
    {
        return new Content(text: 'mail.ai-alert-text');
    }
}
