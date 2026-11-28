<?php

namespace App\Http\Controllers\Api\Lecturer;

use App\Http\Controllers\Controller;
use App\Models\AttendanceLog;
use App\Models\AttendanceSession;
use App\Models\Lesson;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Cache;

class AttendanceController extends Controller
{
    /**
     * GET /api/lecturer/lessons/{lessonId}/attendance
     * Xem trạng thái phiên QR và danh sách điểm danh của buổi học
     */
    public function show(Request $request, $lessonId)
    {
        $lesson = $this->getAuthorizedLesson($lessonId, $request->user()->id);
        $lesson->load([
            'courseClass.subject:id,subject_code,name',
            'courseClass.students' => function ($q) {
                $q->select('users.id', 'user_code', 'name', 'email', 'gender')
                  ->orderBy('user_code');
            },
            'attendanceSession',
            'attendanceLogs',
        ]);

        $logsByStudent = $lesson->attendanceLogs->keyBy('student_id');

        $roster = $lesson->courseClass->students->map(function ($student) use ($logsByStudent) {
            $log = $logsByStudent->get($student->id);

            return [
                'student_id' => $student->id,
                'user_code'  => $student->user_code,
                'name'       => $student->name,
                'email'      => $student->email,
                'gender'     => $student->gender,
                'status'     => $log?->status,
                'method'     => $log?->method,
                'note'       => $log?->note,
                'checked_at' => $log?->checked_at?->toISOString(),
            ];
        });

        return response()->json([
            'lesson'  => [
                'id'            => $lesson->id,
                'lesson_number' => $lesson->lesson_number,
                'lesson_date'   => $lesson->lesson_date,
                'shift_start'   => $lesson->shift_start,
                'shift_end'     => $lesson->shift_end,
                'room'          => $lesson->room,
                'status'        => $lesson->status,
                'class_code'    => $lesson->courseClass->class_code,
                'subject_name'  => $lesson->courseClass->subject->name ?? null,
            ],
            'session' => $lesson->attendanceSession,
            'students' => $roster,
        ]);
    }

    /**
     * POST /api/lecturer/lessons/{lessonId}/attendance/start
     * Mở phiên điểm danh QR (chu kỳ 30 giây)
     */
    public function startSession(Request $request, $lessonId)
    {
        $lesson = $this->getAuthorizedLesson($lessonId, $request->user()->id);

        if ($lesson->status === 'cancelled') {
            return response()->json([
                'message' => 'Buổi học đã bị hủy, không thể mở điểm danh.'
            ], 422);
        }

        if ($lesson->status === 'scheduled') {
            $lesson->update(['status' => 'in_progress']);
        }

        $session = AttendanceSession::updateOrCreate(
            ['lesson_id' => $lesson->id],
            [
                'qr_token'          => Str::random(40),
                'previous_qr_token' => null,
                'expires_at'        => now()->addSeconds(30),
                'is_active'         => true,
            ]
        );

        // Lưu mốc mở phiên và IP giảng viên trong 4 tiếng để đối chiếu đi trễ & khác mạng
        Cache::put("attendance_meta_lesson_{$lesson->id}", [
            'started_at'  => now()->timestamp,
            'lecturer_ip' => $request->ip(),
        ], now()->addHours(4));

        return response()->json([
            'message'     => 'Đã mở phiên điểm danh QR.',
            'ttl_seconds' => 30,
            'data'        => $session,
        ]);
    }

    /**
     * POST /api/lecturer/lessons/{lessonId}/attendance/refresh
     * Xoay vòng mã QR mới (giữ mã cũ thêm 10s grace period)
     */
    public function refreshToken(Request $request, $lessonId)
    {
        $lesson = $this->getAuthorizedLesson($lessonId, $request->user()->id);
        $session = AttendanceSession::where('lesson_id', $lesson->id)->first();

        if (!$session || !$session->is_active) {
            return response()->json([
                'message' => 'Phiên điểm danh chưa được mở hoặc đã kết thúc.'
            ], 400);
        }

        $session->update([
            'previous_qr_token' => $session->qr_token,
            'qr_token'          => Str::random(40),
            'expires_at'        => now()->addSeconds(30),
        ]);

        return response()->json([
            'message'     => 'Đã làm mới mã QR.',
            'ttl_seconds' => 30,
            'data'        => $session->fresh(),
        ]);
    }

    /**
     * POST /api/lecturer/lessons/{lessonId}/attendance/close
     * Đóng phiên QR và tự động đánh vắng không phép cho SV chưa điểm danh
     */
    public function closeSession(Request $request, $lessonId)
    {
        $lesson = $this->getAuthorizedLesson($lessonId, $request->user()->id);
        $session = AttendanceSession::where('lesson_id', $lesson->id)->first();

        if (!$session || !$session->is_active) {
            return response()->json([
                'message' => 'Phiên điểm danh không ở trạng thái đang mở.'
            ], 400);
        }

        $absentCount = DB::transaction(function () use ($lesson, $session) {
            $session->update(['is_active' => false]);

            $allStudentIds = $lesson->courseClass->students()->pluck('users.id')->toArray();
            $loggedStudentIds = AttendanceLog::where('lesson_id', $lesson->id)
                ->pluck('student_id')
                ->toArray();

            $missingIds = array_diff($allStudentIds, $loggedStudentIds);
            $now = now();

            $rows = [];
            foreach ($missingIds as $studentId) {
                $rows[] = [
                    'lesson_id'  => $lesson->id,
                    'student_id' => $studentId,
                    'status'     => 'absent_no_permission',
                    'method'     => 'manual',
                    'note'       => 'Tự động chốt vắng khi kết thúc phiên điểm danh',
                    'checked_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            if (!empty($rows)) {
                AttendanceLog::insert($rows);
            }

            return count($rows);
        });

        return response()->json([
            'message'            => "Đã đóng phiên điểm danh và tự động ghi nhận vắng không phép cho {$absentCount} sinh viên.",
            'auto_absent_count'  => $absentCount,
        ]);
    }

    /**
     * POST /api/lecturer/lessons/{lessonId}/attendance/manual
     * Điểm danh thủ công hoặc cập nhật trạng thái chuyên cần của sinh viên
     */
    public function manualUpdate(Request $request, $lessonId)
    {
        $lesson = $this->getAuthorizedLesson($lessonId, $request->user()->id);

        $validated = $request->validate([
            'records'              => 'required|array|min:1',
            'records.*.student_id' => 'required|integer',
            'records.*.status'     => 'required|in:present,absent_permission,absent_no_permission,late',
            'records.*.note'       => 'nullable|string|max:255',
        ], [
            'records.required'          => 'Danh sách cập nhật điểm danh không được để trống.',
            'records.*.status.in'       => 'Trạng thái phải thuộc: present, absent_permission, absent_no_permission, late.',
        ]);

        $validStudentIds = $lesson->courseClass->students()->pluck('users.id')->toArray();
        $now = now();

        foreach ($validated['records'] as $item) {
            if (!in_array($item['student_id'], $validStudentIds, true)) {
                return response()->json([
                    'message' => "Sinh viên ID {$item['student_id']} không thuộc lớp học phần này."
                ], 422);
            }
        }

        DB::transaction(function () use ($lesson, $validated, $now) {
            foreach ($validated['records'] as $item) {
                AttendanceLog::updateOrCreate(
                    [
                        'lesson_id'  => $lesson->id,
                        'student_id' => $item['student_id'],
                    ],
                    [
                        'status'     => $item['status'],
                        'method'     => 'manual',
                        'note'       => $item['note'] ?? null,
                        'checked_at' => $now,
                    ]
                );
            }
        });

        return response()->json([
            'message'       => 'Cập nhật điểm danh thủ công thành công.',
            'updated_count' => count($validated['records']),
        ]);
    }

    /**
     * Kiểm tra giảng viên có quyền phụ trách buổi học (chính hoặc dạy thay)
     */
    private function getAuthorizedLesson($lessonId, int $lecturerId): Lesson
    {
        $lesson = Lesson::with('courseClass')->findOrFail($lessonId);

        $isMainLecturer = (int) $lesson->courseClass->lecturer_id === $lecturerId;
        $isSubLecturer = $lesson->actual_lecturer_id && (int) $lesson->actual_lecturer_id === $lecturerId;

        if (!$isMainLecturer && !$isSubLecturer) {
            abort(403, 'Bạn không được phân công giảng dạy buổi học này.');
        }

        return $lesson;
    }
}