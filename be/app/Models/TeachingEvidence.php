<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class TeachingEvidence extends Model
{
    protected $table = 'teaching_evidences';
    
    public const UPDATED_AT = null;

    protected $fillable = [
        'journal_id', 
        'file_name', 
        'file_path', 
        'file_type', 
        'file_size'
    ];

    protected $casts = [
        'file_size' => 'integer', 
        'created_at' => 'datetime'
    ];

    protected $appends = [
        'file_url'
    ];

    public function getFileUrlAttribute(): string
    {
        return Storage::disk('public')->url($this->file_path);
    }

    public function journal(): BelongsTo { return $this->belongsTo(TeachingJournal::class, 'journal_id'); }
}