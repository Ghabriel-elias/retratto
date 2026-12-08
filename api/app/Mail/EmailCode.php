<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class EmailCode extends Mailable
{
    public function __construct(public readonly string $code, public readonly string $name) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Seu código do Retratto: {$this->code}");
    }

    public function content(): Content
    {
        return new Content(view: 'mail.email-code', text: 'mail.email-code-text');
    }
}
