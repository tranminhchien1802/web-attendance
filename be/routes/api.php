<?php

use App\Http\Controllers\Api\Admin\ClassController;
use App\Http\Controllers\Api\Admin\FacultyController;
use App\Http\Controllers\Api\Admin\LessonController;
use App\Http\Controllers\Api\Admin\SubjectController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AdminTimetableController;
use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PortalController;
use App\Http\Controllers\Api\PortalWorkController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes (Không cần Token)
|--------------------------------------------------------------------------
*/
Route::post('/login', [AuthController::class, 'login']);

/*
|--------------------------------------------------------------------------
| Protected Routes - Dùng chung cho mọi Role đã đăng nhập
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
});

Route::middleware(['auth:sanctum', 'role:admin'])->group(function () {
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::patch('/users/{user}', [UserController::class, 'update']);
    Route::delete('/users/{user}', [UserController::class, 'destroy']);
    Route::patch('/users/{user}/role', [UserController::class, 'updateRole']);
});

Route::middleware(['auth:sanctum', 'role:lecturer,student'])->get('/portal', [PortalController::class, 'index']);
Route::middleware(['auth:sanctum', 'role:lecturer,student'])->get('/portal/announcements', [AnnouncementController::class, 'feed']);
Route::middleware(['auth:sanctum', 'role:student', 'throttle:30,1'])
    ->post('/portal/attendance/check-in', [PortalWorkController::class, 'checkIn']);

Route::middleware(['auth:sanctum', 'role:lecturer'])->prefix('portal')->group(function () {
    Route::patch('/lessons/{lesson}/attendance', [PortalWorkController::class, 'saveAttendance'])->whereNumber('lesson');
    Route::post('/lessons/{lesson}/qr', [PortalWorkController::class, 'openQr'])->whereNumber('lesson');
    Route::delete('/lessons/{lesson}/qr', [PortalWorkController::class, 'closeQr'])->whereNumber('lesson');
    Route::post('/journals', [PortalWorkController::class, 'saveJournal']);
    Route::post('/classes/{classCode}/journals/import', [PortalWorkController::class, 'importJournals']);
    Route::patch('/journals/{journal}', [PortalWorkController::class, 'saveJournal'])->whereNumber('journal');
    Route::delete('/journals/{journal}', [PortalWorkController::class, 'deleteJournal'])->whereNumber('journal');
    Route::patch('/classes/{classCode}/grades/{studentCode}', [PortalWorkController::class, 'saveGrade']);
    Route::patch('/classes/{classCode}/attendance-settings', [PortalWorkController::class, 'saveSettings']);
});

/*
|--------------------------------------------------------------------------
| Admin Routes - Chỉ dành cho Quản trị viên (role: admin)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
    Route::get('/announcements', [AnnouncementController::class, 'index']);
    Route::post('/announcements', [AnnouncementController::class, 'store']);
    Route::put('/announcements/{announcement}', [AnnouncementController::class, 'update'])->whereNumber('announcement');

    Route::get('/timetable/classes', [AdminTimetableController::class, 'classes']);
    Route::get('/timetable/classes/{class}/lessons', [AdminTimetableController::class, 'lessons'])->whereNumber('class');
    Route::post('/timetable/classes/{class}/lessons', [AdminTimetableController::class, 'store'])->whereNumber('class');
    Route::put('/timetable/lessons/{lesson}', [AdminTimetableController::class, 'update'])->whereNumber('lesson');
    Route::patch('/timetable/lessons/{lesson}/cancel', [AdminTimetableController::class, 'cancel'])->whereNumber('lesson');

    // Quản lý Khoa
    Route::get('/faculties', [FacultyController::class, 'index']);
    Route::post('/faculties', [FacultyController::class, 'store']);
    Route::get('/faculties/{id}', [FacultyController::class, 'show']);
    Route::put('/faculties/{id}', [FacultyController::class, 'update']);
    Route::patch('/faculties/{id}/toggle-status', [FacultyController::class, 'toggleStatus']);

    // Quản lý Người dùng (GV / SV / Admin)
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::get('/users/{id}', [UserController::class, 'show']);
    Route::put('/users/{id}', [UserController::class, 'update']);
    Route::post('/users/{user}/reset-password', [UserController::class, 'resetPassword']);
    Route::delete('/users/{user}', [UserController::class, 'destroy']);
    Route::patch('/users/{id}/toggle-status', [UserController::class, 'toggleStatus']);

    // Quản lý Môn học
    Route::get('/subjects', [SubjectController::class, 'index']);
    Route::post('/subjects', [SubjectController::class, 'store']);
    Route::get('/subjects/{id}', [SubjectController::class, 'show']);
    Route::put('/subjects/{id}', [SubjectController::class, 'update']);
    Route::delete('/subjects/{id}', [SubjectController::class, 'destroy']);

    // Quản lý Lớp học phần & Gán Sinh viên (FR-02)
    Route::get('/classes', [ClassController::class, 'index']);
    Route::post('/classes', [ClassController::class, 'store']);
    Route::get('/classes/{id}', [ClassController::class, 'show']);
    Route::put('/classes/{id}', [ClassController::class, 'update']);
    Route::delete('/classes/{id}', [ClassController::class, 'destroy']);
    Route::post('/classes/{id}/students', [ClassController::class, 'addStudents']);
    Route::delete('/classes/{id}/students/{studentId}', [ClassController::class, 'removeStudent']);

    // Quản lý Lịch buổi học & Chống trùng lịch BR-01 (FR-11)
    Route::get('/lessons', [LessonController::class, 'index']);
    Route::post('/lessons', [LessonController::class, 'store']);
    Route::get('/lessons/{id}', [LessonController::class, 'show']);
    Route::put('/lessons/{id}', [LessonController::class, 'update']);
    Route::delete('/lessons/{id}', [LessonController::class, 'destroy']);
});
