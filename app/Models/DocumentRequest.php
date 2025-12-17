<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DocumentRequest extends Model
{
    use HasFactory;

    public const STATUS_PENDING = 'pending';
    public const STATUS_DONE = 'done';
    public const STATUS_REJECTED = 'rejected';
    public const STATUS_CLAIMED = 'claimed';
    public const STATUS_NO_ARRIVAL = 'no_arrival';

    protected $table = 'requests';

    protected $fillable = [
        'resident_id',
        'document_id',
        'request_type',
        'requester_name',
        'purpose',
        'quantity',
        'content',
        'status',
        'staff_name',
    ];

    protected $casts = [
        'resident_id' => 'integer',
        'document_id' => 'integer',
        'quantity' => 'integer',
    ];

    public function resident(): BelongsTo
    {
        return $this->belongsTo(Resident::class);
    }

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class);
    }
}


