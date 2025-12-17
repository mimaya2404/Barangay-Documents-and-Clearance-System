<?php

namespace App\Mail;

use App\Models\DocumentRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RequestDeclinedNotification extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public DocumentRequest $documentRequest
    ) {}

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $documentName = $this->documentRequest->document?->name ?? 'Document Request';
        
        return new Envelope(
            from: new Address(
                config('mail.from.address', 'noreply@casinglotbarangay.com'),
                config('mail.from.name', 'Casinglot Barangay')
            ),
            subject: "Your {$documentName} Request has been Declined",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.request-declined',
            with: [
                'residentName' => $this->documentRequest->requester_name,
                'documentName' => $this->documentRequest->document?->name ?? 'Document Request',
                'requestDate' => $this->documentRequest->created_at?->format('F d, Y'),
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}

