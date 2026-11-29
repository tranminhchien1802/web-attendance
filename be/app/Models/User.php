<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, Notifiable;

    public const ROLE_ADMIN = 'admin';
    public const ROLE_LECTURER = 'lecturer';
    public const ROLE_TEACHER = self::ROLE_LECTURER;
    public const ROLE_STUDENT = 'student';

    protected $fillable = [
        'user_code',
        'name',
        'email',
        'password',
        'phone',
        'gender',
        'role',
        'faculty_id',
        'department_id', // Đã bổ sung khớp với bảng users (3NF)
        'avatar',
        'is_active',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'password' => 'hashed',
    ];

    /**
     * Khoa trực thuộc (NULL nếu là Admin hệ thống)
     */
    public function faculty(): BelongsTo
    {
        return $this->belongsTo(Faculty::class, 'faculty_id');
    }

    /**
     * Bộ môn trực thuộc (Dành cho Giảng viên)
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'department_id');
    }

    /**
     * Danh sách lớp học phần sinh viên đã đăng ký (bảng trung gian class_students)
     */
    public function enrolledClasses(): BelongsToMany
    {
        return $this->belongsToMany(CourseClass::class, 'class_students', 'student_id', 'class_id')
            ->withPivot('joined_at');
    }

    /**
     * Danh sách lớp học phần giảng viên được phân công chính (bảng classes)
     */
    public function teachingClasses(): HasMany
    {
        return $this->hasMany(CourseClass::class, 'lecturer_id');
    }

    /**
     * Danh sách buổi học giảng viên nhận dạy thay (bảng lessons.actual_lecturer_id)
     */
    public function substituteLessons(): HasMany
    {
        return $this->hasMany(Lesson::class, 'actual_lecturer_id');
    }

    /**
     * Lịch sử lượt điểm danh của sinh viên (bảng attendance_logs)
     */
    public function attendanceLogs(): HasMany
    {
        return $this->hasMany(AttendanceLog::class, 'student_id');
    }

    /**
     * Danh sách nhật ký bài giảng / sổ đầu bài của giảng viên (bảng teaching_journals)
     */
    public function teachingJournals(): HasMany
    {
        return $this->hasMany(TeachingJournal::class, 'lecturer_id');
    }

    /**
     * Thông báo hệ thống gửi cho người dùng
     * Đặt tên systemNotifications để tránh xung đột với method notifications() của Notifiable trait
     */
    public function systemNotifications(): HasMany
    {
        return $this->hasMany(Notification::class, 'user_id');
    }
}