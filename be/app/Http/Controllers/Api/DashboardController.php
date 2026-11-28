<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AttendanceLog;
use App\Models\CourseClass;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Lesson;
use App\Models\Notification;
use App\Models\Subject;
use App\Models\TeachingJournal;
use App\Models\User;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * GET /api/admin/dashboard
     */
    public function admin(Request $request)
    {
        $today = now()->toDateString();

        return response()->json([
            'stats' => [
                'total_users'       => User::count(),
                'total_students'    => User::where('role', 'student')->count(),
                'total_lecturers'   => User::where('role', 'lecturer')->count(),
                'total_faculties'   => Faculty::count(),
                'total_departments' => Department::count(),
                'total_subjects'    => Subject::count(),
                'total_classes'     => CourseClass::count(),
                'lessons_today'     => Lesson::whereDate('lesson_date', $today)->count(),
                'journals_submitted'=> TeachingJournal::where('status', 'submitted')->count(),
                'journals_draft'    => TeachingJournal::where('status', 'draft')->count(),
            ],
            'today_lessons' => Lesson::with([
                'courseClass.subject:id,subject_code,name',
                'courseClass.lecturer:id,user_code,name',
            ])
                ->whereDate('lesson_date', $today)
                ->orderBy('shift_start')
                ->get(),
            'unread_notifications' => Notification::where('user_id', $request->user()->id)
                ->where('is_read', false)
                ->count(),
        ]);
    }

    /**
     * GET /api/lecturer/dashboard
     */
    public function lecturer(Request $request)
    {
        $lecturer = $request->user();
        $today = now()->toDateString();

        $classIds = CourseClass::where('lecturer_id', $lecturer->id)->pluck('id');

        $todayLessons = Lesson::with([
            'courseClass.subject:id,subject_code,name',
            'journal:id,lesson_id,status,topic_title',
            'attendanceSession:id,lesson_id,is_active',
        ])
            ->where(function ($q) use ($classIds, $lecturer) {
                $q->whereIn('class_id', $classIds)
                  ->orWhere('actual_lecturer_id', $lecturer->id);
            })
            ->whereDate('lesson_date', $today)
            ->orderBy('shift_start')
            ->get();

        $draftJournalsCount = TeachingJournal::where('lecturer_id', $lecturer->id)
            ->where('status', 'draft')
            ->count();

        $submittedJournalsCount = TeachingJournal::where('lecturer_id', $lecturer->id)
            ->where('status', 'submitted')
            ->count();

        return response()->json([
            'stats' => [
                'total_classes'      => $classIds->count(),
                'lessons_today'      => $todayLessons->count(),
                'journals_draft'     => $draftJournalsCount,
                'journals_submitted' => $submittedJournalsCount,
            ],
            'today_lessons'        => $todayLessons,
            'unread_notifications' => Notification::where('user_id', $lecturer->id)
                ->where('is_read', false)
                ->count(),
        ]);
    }

    /**
     * GET /api/student/dashboard
     * Tính chuyên cần theo gắn cờ cảnh báo vàng (>=10%) / đỏ cấm thi (>=20%)
     */
    public function student(Request $request)
    {
        $student = $request->user();
        $today = now()->toDateString();

        $enrolledClasses = $student->enrolledClasses()
            ->with(['subject:id,subject_code,name,credits,theory_hours,practical_hours', 'lecturer:id,name'])
            ->get();

        $classIds = $enrolledClasses->pluck('id');

        $todayLessons = Lesson::with([
            'courseClass.subject:id,subject_code,name',
            'courseClass.lecturer:id,name',
            'attendanceLogs' => fn ($q) => $q->where('student_id', $student->id),
        ])
            ->whereIn('class_id', $classIds)
            ->whereDate('lesson_date', $today)
            ->orderBy('shift_start')
            ->get();

        $courseSummaries = [];
        $warnings = [];

        foreach ($enrolledClasses as $class) {
            $subject = $class->subject;
            $totalSubjectHours = (int) $subject->theory_hours + (int) $subject->practical_hours;

            $absentHours = (int) AttendanceLog::where('attendance_logs.student_id', $student->id)
                ->whereIn('attendance_logs.status', ['absent_permission', 'absent_no_permission'])
                ->join('lessons', 'attendance_logs.lesson_id', '=', 'lessons.id')
                ->where('lessons.class_id', $class->id)
                ->sum('lessons.hours');

            $absentRate = $totalSubjectHours > 0
                ? round(($absentHours / $totalSubjectHours) * 100, 2)
                : 0;

            $warningLevel = 'normal';
            if ($absentRate >= 20) {
                $warningLevel = 'danger'; // Cấm thi đỏ
                $warnings[] = [
                    'level'       => 'danger',
                    'class_code'  => $class->class_code,
                    'subject'     => $subject->name,
                    'absent_rate' => $absentRate,
                    'message'     => "CẢNH BÁO ĐỎ: Bạn đã vắng {$absentHours}/{$totalSubjectHours} tiết ({$absentRate}%), có nguy cơ bị cấm thi!",
                ];
            } elseif ($absentRate >= 10) {
                $warningLevel = 'warning'; // Cảnh báo vàng
                $warnings[] = [
                    'level'       => 'warning',
                    'class_code'  => $class->class_code,
                    'subject'     => $subject->name,
                    'absent_rate' => $absentRate,
                    'message'     => "CẢNH BÁO VÀNG: Bạn đã vắng {$absentHours}/{$totalSubjectHours} tiết ({$absentRate}%).",
                ];
            }

            $courseSummaries[] = [
                'class_id'            => $class->id,
                'class_code'          => $class->class_code,
                'subject_name'        => $subject->name,
                'lecturer_name'       => $class->lecturer->name,
                'total_subject_hours' => $totalSubjectHours,
                'absent_hours'        => $absentHours,
                'absent_rate'         => $absentRate,
                'warning_level'       => $warningLevel,
            ];
        }

        return response()->json([
            'stats' => [
                'enrolled_classes' => $enrolledClasses->count(),
                'lessons_today'    => $todayLessons->count(),
                'warning_courses'  => count($warnings),
            ],
            'warnings'             => $warnings,
            'course_summaries'     => $courseSummaries,
            'today_lessons'        => $todayLessons,
            'unread_notifications' => Notification::where('user_id', $student->id)
                ->where('is_read', false)
                ->count(),
        ]);
    }
}