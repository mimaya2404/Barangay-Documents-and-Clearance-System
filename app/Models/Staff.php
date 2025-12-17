<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Staff extends Model
{
    use HasFactory;

    protected $fillable = [
        'first_name',
        'middle_name',
        'last_name',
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
}


