<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Document extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'category',
        'description',
        'price',
        'template_html',
        'docx_path',
        'placeholders',
        'bold_placeholders',
        'disabled',
        'created_by',
    ];

    protected $casts = [
        'placeholders' => 'array',
        'price' => 'decimal:2',
        'bold_placeholders' => 'boolean',
        'disabled' => 'boolean',
    ];
}


