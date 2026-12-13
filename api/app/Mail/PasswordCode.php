<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class PasswordCode extends Mailable
{
    public function __construct(public readonly string $code, public readonly string $name) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Código para criar uma senha nova: {$this->code}");
    }

    public function content(): Content
    {
        return new Content(view: 'mail.password-code', text: 'mail.password-code-text');
    }
}
