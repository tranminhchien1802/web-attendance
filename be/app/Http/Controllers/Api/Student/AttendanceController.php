<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\AttendanceLog;
use App\Models\AttendanceSession;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class AttendanceController extends Controller
{
    /**
     * POST /api/student/attendance/scan
     * Sinh viên quét mã QR điểm danh
     */
    public function scanQr(Request $request)
    {
        $validated = $request->validate([
            'qr_token'  => 'required|string|max:255',
            'device_id' => 'nullable|string|max:100',
        ], [
            'qr_token.required' => 'Mã QR không hợp lệ.',
        ]);

        $student = $request->user();
        $token = $validated['qr_token'];
        $now = now();

        // Tìm phiên điểm danh đang mở khớp với qr_token hiện tại hoặc previous_qr_token
        $session = AttendanceSession::with('lesson.courseClass.subject')
            ->where('is_active', true)
            ->where(function ($q) use ($token) {
                $q->where('qr_token', $token)
                  ->orWhere('previous_qr_token', $token);
            })
            ->first();

        if (!$session) {
            return response()->json([
                'message' => 'Mã QR không tồn tại hoặc phiên điểm danh đã đóng.'
            ], 422);
        }

        // Kiểm tra hạn dùng: token hiện tại <= expires_at, hoặc token liền trước trong 10s grace period
        $isValidCurrent = ($session->qr_token === $token) && $now->lte($session->expires_at);
        $isValidGrace = ($session->previous_qr_token === $token)
            && (($now->timestamp - $session->updated_at->timestamp) <= 10);

        if (!$isValidCurrent && !$isValidGrace) {
            return response()->json([
                'message' => 'Mã QR đã hết hạn. Vui lòng quét mã mới trên màn hình.'
            ], 422);
        }

        $lesson = $session->lesson;

        // Kiểm tra sinh viên có thuộc lớp học phần này không
        $isEnrolled = $lesson->courseClass->students()
            ->where('users.id', $student->id)
            ->exists();

        if (!$isEnrolled) {
            return response()->json([
                'message' => 'Bạn không có tên trong danh sách lớp học phần này.'
            ], 403);
        }

        // Chống quét trùng cho cùng sinh viên
        $alreadyChecked = AttendanceLog::where('lesson_id', $lesson->id)
            ->where('student_id', $student->id)
            ->exists();

        if ($alreadyChecked) {
            return response()->json([
                'message' => 'Bạn đã điểm danh cho buổi học này rồi.'
            ], 422);
        }

        // Chống điểm danh hộ qua Device Fingerprint (device_id)
        if (!empty($validated['device_id'])) {
            $deviceUsedByOther = AttendanceLog::where('lesson_id', $lesson->id)
                ->where('device_id', $validated['device_id'])
                ->where('student_id', '!=', $student->id)
                ->exists();

            if ($deviceUsedByOther) {
                return response()->json([
                    'message' => 'Thiết bị này đã được dùng để điểm danh cho một sinh viên khác trong buổi học.'
                ], 422);
            }
        }

        $meta = Cache::get("attendance_meta_lesson_{$lesson->id}");
        $startedAt = $meta['started_at'] ?? $session->created_at->timestamp;
        $minutesLate = floor(($now->timestamp - $startedAt) / 60);

        // Quét sau khi mở phiên quá 15 phút -> tự động ghi nhận đi trễ
        $status = $minutesLate > 15 ? 'late' : 'present';

        // Đối chiếu IP với giảng viên (chỉ gắn cờ cảnh báo, không chặn sinh viên dùng 4G)
        $note = null;
        if (!empty($meta['lecturer_ip']) && $meta['lecturer_ip'] !== $request->ip()) {
            $note = 'Lưu ý: Quét khác mạng với giảng viên';
        }

        $log = AttendanceLog::create([
            'lesson_id'  => $lesson->id,
            'student_id' => $student->id,
            'status'     => $status,
            'method'     => 'qr',
            'device_id'  => $validated['device_id'] ?? null,
            'ip_address' => $request->ip(),
            'note'       => $note,
            'checked_at' => $now,
        ]);

        return response()->json([
            'message' => 'Điểm danh thành công.',
            'data'    => [
                'log_id'       => $log->id,
                'class_code'   => $lesson->courseClass->class_code,
                'subject_name' => $lesson->courseClass->subject->name ?? null,
                'lesson_number'=> $lesson->lesson_number,
                'status'       => $log->status,
                'checked_at'   => $log->checked_at->toISOString(),
            ],
        ], 201);
    }

    /**
     * GET /api/student/attendance/history?class_id=
     * Xem lịch sử điểm danh của sinh viên
     */
    public function history(Request $request)
    {
        $student = $request->user();

        $query = AttendanceLog::with([
            'lesson:id,class_id,lesson_number,hours,room,lesson_date,shift_start,shift_end',
            'lesson.courseClass:id,class_code,subject_id,semester,academic_year',
            'lesson.courseClass.subject:id,subject_code,name',
        ])->where('student_id', $student->id);

        if ($request->filled('class_id')) {
            $classId = $request->class_id;
            $query->whereHas('lesson', fn ($q) => $q->where('class_id', $classId));
        }

        return response()->json([
            'data' => $query->latest('checked_at')->get()
        ]);
    }
}