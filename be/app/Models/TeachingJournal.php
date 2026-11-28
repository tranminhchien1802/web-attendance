<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TeachingJournal extends Model
{
    protected $fillable = [
        'lesson_id', 
        'lecturer_id', 
        'topic_title', 
        'actual_hours',
        'teaching_content', 
        'student_feedback_notes', 
        'status',
    ];

    protected $casts = [
        'actual_hours' => 'integer'
    ];

    public function lesson(): BelongsTo { return $this->belongsTo(Lesson::class, 'lesson_id'); }
    public function lecturer(): BelongsTo { return $this->belongsTo(User::class, 'lecturer_id'); }
    public function evidences(): HasMany { return $this->hasMany(TeachingEvidence::class, 'journal_id'); }
}