<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class PortalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $teacher = $user->role === User::ROLE_LECTURER;
        $classes = DB::table('classes')
            ->join('subjects', 'subjects.id', '=', 'classes.subject_id')
            ->join('faculties', 'faculties.id', '=', 'subjects.faculty_id')
            ->select('classes.*', 'subjects.name', 'subjects.theory_hours', 'subjects.practical_hours', 'faculties.name as faculty')
            ->selectSub(DB::table('class_students')->whereColumn('class_id', 'classes.id')->selectRaw('count(*)'), 'student_count')
            ->when(
                $teacher,
                fn ($query) => $query->where('classes.lecturer_id', $user->id),
                fn ($query) => $query->whereExists(
                    DB::table('class_students')->whereColumn('class_id', 'classes.id')->where('student_id', $user->id)
                )
            )
            ->orderBy('classes.class_code')->get();
        $classIds = $classes->pluck('id');

        $rosters = DB::table('class_students as members')
            ->join('users', 'users.id', '=', 'members.student_id')
            ->leftJoin('faculties', 'faculties.id', '=', 'users.faculty_id')
            ->leftJoin('class_grades as grades', 'grades.class_student_id', '=', 'members.id')
            ->whereIn('members.class_id', $classIds)
            ->when(!$teacher, fn ($query) => $query->where('members.student_id', $user->id))
            ->orderBy('users.user_code')
            ->get(['members.class_id', 'users.user_code', 'users.name', 'users.email', 'users.major',
                'faculties.name as faculty', 'users.faculty as legacy_faculty', 'grades.process', 'grades.exam'])
            ->groupBy('class_id');
        $lessons = DB::table('lessons')->whereIn('class_id', $classIds)->where('status', '!=', 'cancelled')
            ->orderBy('lesson_date')->orderBy('shift_start')->orderBy('id')->get();
        $lessonIds = $lessons->pluck('id');

        $markColumns = ['logs.lesson_id', 'users.user_code', 'logs.status', 'logs.note', 'logs.updated_at'];
        if ($teacher) {
            array_push($markColumns, 'logs.latitude', 'logs.longitude', 'logs.location_accuracy', 'logs.location_distance', 'logs.location_recorded_at');
        }
        $marks = DB::table('attendance_logs as logs')->join('users', 'users.id', '=', 'logs.student_id')
            ->whereIn('logs.lesson_id', $lessonIds)
            ->when(!$teacher, fn ($query) => $query->where('logs.student_id', $user->id))
            ->get($markColumns)->groupBy('lesson_id');
        $sessions = $teacher ? DB::table('attendance_sessions')->whereIn('lesson_id', $lessonIds)->get()->keyBy('lesson_id') : collect();
        $journals = $teacher ? DB::table('teaching_journals')->whereIn('lesson_id', $lessonIds)->get()->keyBy('lesson_id') : collect();
        $classLessons = $lessons->groupBy('class_id');

        $result = $classes->map(function ($class) use ($rosters, $classLessons, $marks, $sessions, $journals, $teacher, $user) {
            $roster = $rosters->get($class->id, collect());
            $lessons = $classLessons->get($class->id, collect())->map(function ($lesson) use ($marks, $sessions, $journals, $teacher) {
                $lessonMarks = $marks->get($lesson->id, collect());
                $records = $lessonMarks->mapWithKeys(fn ($mark) => [
                    $mark->user_code => match ($mark->status) {
                        'absent_no_permission' => 'absent',
                        'absent_permission' => 'excused',
                        'late' => 'late',
                        default => 'present',
                    },
                ]);
                $session = $sessions->get($lesson->id);
                $journal = $journals->get($lesson->id);

                return [
                    'id' => (string) $lesson->id,
                    'date' => $lesson->lesson_date,
                    'room' => $lesson->room,
                    'periods' => (int) $lesson->hours,
                    'shiftStart' => (int) $lesson->shift_start,
                    'shiftEnd' => (int) $lesson->shift_end,
                    'startTime' => $lesson->starts_at ? substr($lesson->starts_at, 0, 5) : null,
                    'endTime' => $lesson->ends_at ? substr($lesson->ends_at, 0, 5) : null,
                    'type' => $lesson->type,
                    'records' => (object) $records->all(),
                    'attendanceNotes' => $teacher ? (object) $lessonMarks->pluck('note', 'user_code')->filter(fn ($note) => $note !== null)->all() : (object) [],
                    ...($teacher ? ['attendanceLocations' => (object) $lessonMarks
                        ->filter(fn ($mark) => $mark->location_recorded_at !== null)
                        ->mapWithKeys(fn ($mark) => [$mark->user_code => [
                            'latitude' => (float) $mark->latitude,
                            'longitude' => (float) $mark->longitude,
                            'accuracy' => (float) $mark->location_accuracy,
                            'distance' => $mark->location_distance === null ? null : (int) $mark->location_distance,
                            'recordedAt' => Carbon::parse($mark->location_recorded_at)->getTimestampMs(),
                        ]])->all()] : []),
                    'attendanceUpdatedAt' => !$teacher && $lessonMarks->first()?->updated_at
                        ? Carbon::parse($lessonMarks->first()->updated_at)->getTimestampMs()
                        : null,
                    'qr' => $session ? [
                        'token' => $session->qr_token,
                        'expiresAt' => Carbon::parse($session->expires_at)->getTimestampMs(),
                        'createdAt' => Carbon::parse($session->updated_at ?? $session->expires_at)->getTimestampMs(),
                        'closed' => !(bool) $session->is_active,
                        'hasReference' => $session->reference_latitude !== null && $session->reference_longitude !== null,
                    ] : null,
                    'journal' => $journal ? [
                        'id' => (string) $journal->id,
                        'topic' => $journal->topic_title,
                        'content' => $journal->teaching_content,
                        'homework' => $journal->homework ?? '',
                        'periods' => (int) $journal->actual_hours,
                        'theoryPeriods' => $journal->theory_periods === null ? null : (int) $journal->theory_periods,
                        'practicePeriods' => $journal->practice_periods === null ? null : (int) $journal->practice_periods,
                        'notes' => $journal->student_feedback_notes ?? '',
                        'headcount' => $journal->headcount === null ? null : (int) $journal->headcount,
                        'confirmed' => $journal->status === 'submitted',
                    ] : null,
                ];
            });

            return [
                'id' => $class->class_code,
                'code' => $class->class_code,
                'name' => $class->name,
                'room' => $class->room_default,
                'faculty' => $class->faculty,
                'lecturer' => $teacher ? $user->name : null,
                'semester' => $class->semester,
                'academicYear' => $class->academic_year,
                'studentCount' => (int) $class->student_count,
                'roster' => $roster->map(fn ($student) => [
                    'id' => $student->user_code,
                    'studentId' => $student->user_code,
                    'fullName' => $student->name,
                    'email' => $student->email,
                    'faculty' => $student->faculty ?? $student->legacy_faculty ?? '',
                    'major' => $student->major ?? '',
                ]),
                'grades' => (object) $roster->mapWithKeys(fn ($student) => [$student->user_code => array_filter([
                    'process' => $student->process === null ? null : (float) $student->process,
                    'exam' => $student->exam === null ? null : (float) $student->exam,
                ], fn ($score) => $score !== null)])->map(fn (array $grade) => (object) $grade)->all(),
                'settings' => [
                    'totalPeriods' => (int) ($class->attendance_total_periods ?? (($class->theory_hours + $class->practical_hours) ?: 45)),
                    'threshold' => (int) $class->absence_threshold,
                    'includeExcused' => (bool) $class->count_excused_absences,
                ],
                'lessons' => $lessons,
            ];
        });

        return response()->json(['data' => $result])->header('Cache-Control', 'no-store');
    }
}
