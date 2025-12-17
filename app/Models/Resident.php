<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Resident extends Model
{
    use HasFactory;

    protected $fillable = [
        'first_name',
        'middle_name',
        'last_name',
        'sex',
        'civil_status',
        'place_of_birth',
        'citizenship',
        'birthday',
        'age',
        'zone',
        'phone_number',
        'email',
        'password',
        'is_banned',
    ];

    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'is_banned' => 'boolean',
    ];

    public function requests(): HasMany
    {
        return $this->hasMany(DocumentRequest::class);
    }
}


