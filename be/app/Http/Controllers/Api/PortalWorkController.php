<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class PortalWorkController extends Controller
{
    public function saveAttendance(Request $request, int $lesson): Response
    {
        $data = $request->validate([
            'periods' => ['required', 'integer', 'between:1,20'],
            'records' => ['present', 'array'],
            'records.*' => ['required', Rule::in(['present', 'absent', 'excused', 'late'])],
            'notes' => ['sometimes', 'array'],
            'notes.*' => ['nullable', 'string', 'max:255'],
        ]);

        $studentIds = DB::transaction(function () use ($request, $lesson, $data) {
            $slot = $this->teacherLesson($request, $lesson, lock: true);
            $students = DB::table('class_students as members')->join('users', 'users.id', '=', 'members.student_id')
                ->where('members.class_id', $slot->class_id)->pluck('members.student_id', 'users.user_code');
            $now = now();
            $rows = [];
            foreach ($data['records'] as $code => $status) {
                if (!$students->has($code)) {
                    throw ValidationException::withMessages(['records' => 'Danh sách chứa sinh viên không thuộc lớp.']);
                }
                $rows[] = [
                    'lesson_id' => $lesson, 'student_id' => $students[$code],
                    'status' => match ($status) {
                        'absent' => 'absent_no_permission',
                        'excused' => 'absent_permission',
                        default => $status,
                    },
                    'method' => 'manual', 'created_at' => $now, 'updated_at' => $now, 'checked_at' => $now,
                ];
            }
            if ($rows) {
                DB::table('attendance_logs')->upsert($rows, ['lesson_id', 'student_id'], ['status', 'method', 'updated_at', 'checked_at']);
            }
            foreach ($data['notes'] ?? [] as $code => $note) {
                $mark = DB::table('attendance_logs')->where('lesson_id', $lesson)->where('student_id', $students->get($code));
                if (!$students->has($code) || !$mark->exists()) {
                    throw ValidationException::withMessages(['notes' => "Hãy chọn trạng thái cho sinh viên {$code} trước khi lưu ghi chú."]);
                }
                $mark->update(['note' => $note, 'updated_at' => $now]);
            }
            DB::table('lessons')->where('id', $lesson)->update(['hours' => $data['periods'], 'updated_at' => $now]);

            return array_column($rows, 'student_id');
        });

        return response()->noContent()
            ->header('X-Attendance-Teacher', (string) $request->user()->id)
            ->header('X-Attendance-Students', implode(',', $studentIds));
    }

    public function openQr(Request $request, int $lesson): Response
    {
        $data = $request->validate([
            'duration' => ['required', 'integer', 'between:1,30'],
            'reference' => ['sometimes', 'required', 'array:latitude,longitude'],
            'reference.latitude' => ['required_with:reference', 'numeric', 'between:-90,90'],
            'reference.longitude' => ['required_with:reference', 'numeric', 'between:-180,180'],
        ]);
        DB::transaction(function () use ($request, $lesson, $data) {
            $this->teacherLesson($request, $lesson, lock: true);
            $now = now();
            DB::table('attendance_sessions')->upsert([[
                'lesson_id' => $lesson, 'qr_token' => strtoupper(bin2hex(random_bytes(8))),
                'expires_at' => $now->copy()->addMinutes($data['duration']),
                'previous_qr_token' => null, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now,
                'reference_latitude' => $data['reference']['latitude'] ?? null,
                'reference_longitude' => $data['reference']['longitude'] ?? null,
            ]], ['lesson_id'], ['qr_token', 'expires_at', 'previous_qr_token', 'is_active', 'updated_at', 'reference_latitude', 'reference_longitude']);
        });

        return response()->noContent();
    }

    public function closeQr(Request $request, int $lesson): Response
    {
        $data = $request->validate(['token' => ['required', 'regex:/\A[A-F0-9]{16}\z/']]);
        DB::transaction(function () use ($request, $lesson, $data) {
            $this->teacherLesson($request, $lesson, lock: true);
            DB::table('attendance_sessions')->where('lesson_id', $lesson)->where('qr_token', $data['token'])
                ->update(['is_active' => false]);
        });

        return response()->noContent();
    }

    public function checkIn(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string', 'regex:/\A[A-F0-9]{16}\z/i'],
            'location' => ['required', 'array:latitude,longitude,accuracy'],
            'location.latitude' => ['required', 'numeric', 'between:-90,90'],
            'location.longitude' => ['required', 'numeric', 'between:-180,180'],
            'location.accuracy' => ['required', 'numeric', 'between:0,40000000'],
        ], [
            'location.required' => 'Cần vị trí thiết bị để điểm danh bằng mã.',
            'location.*.required' => 'Vị trí thiết bị chưa đầy đủ. Hãy thử lại.',
            'location.*.between' => 'Vị trí thiết bị không hợp lệ. Hãy thử lại.',
            'location.*.numeric' => 'Vị trí thiết bị không hợp lệ. Hãy thử lại.',
        ]);
        $token = strtoupper($data['token']);
        $student = $request->user();
        $location = $data['location'];

        return DB::transaction(function () use ($token, $student, $location) {
            $lessonId = DB::table('attendance_sessions')->where('qr_token', $token)->value('lesson_id');
            $invalid = 'Mã QR không hợp lệ, đã đóng hoặc hết hạn.';
            abort_if(!$lessonId, 422, $invalid);
            $lesson = DB::table('lessons')->where('id', $lessonId)->lockForUpdate()->first();
            $session = DB::table('attendance_sessions')->where('lesson_id', $lessonId)->where('qr_token', $token)->lockForUpdate()->first();
            abort_if(!$lesson || $lesson->status === 'cancelled' || !$session || !$session->is_active || Carbon::parse($session->expires_at)->lte(now()), 422, $invalid);
            abort_unless(DB::table('class_students')->where('class_id', $lesson->class_id)->where('student_id', $student->id)->exists(), 403, 'Bạn không thuộc lớp của mã QR này.');

            $identity = ['lesson_id' => $lessonId, 'student_id' => $student->id];
            $mark = DB::table('attendance_logs')->where($identity)->lockForUpdate()->first(['status', 'location_recorded_at']);
            $duplicate = in_array($mark?->status, ['present', 'late'], true);
            $saveLocation = $mark?->location_recorded_at === null;
            $now = now();
            if (!$duplicate) {
                DB::table('attendance_logs')->upsert([[
                    ...$identity, 'status' => 'present', 'method' => 'qr',
                    'created_at' => $now, 'updated_at' => $now, 'checked_at' => $now,
                ]], ['lesson_id', 'student_id'], ['status', 'method', 'updated_at', 'checked_at']);
            }
            if ($saveLocation) {
                DB::table('attendance_logs')->where($identity)->update([
                    'latitude' => $location['latitude'],
                    'longitude' => $location['longitude'],
                    'location_accuracy' => $location['accuracy'],
                    'location_distance' => $this->distanceFromReference($location, $session),
                    'location_recorded_at' => $now,
                    'updated_at' => $now,
                ]);
            }
            $class = DB::table('classes')->where('id', $lesson->class_id)->first(['class_code', 'lecturer_id']);
            $code = $class->class_code;

            return response()->json([
                'date' => $lesson->lesson_date,
                'duplicate' => $duplicate,
                'message' => match (true) {
                    !$duplicate => "Điểm danh thành công lớp {$code}. Đã lưu vị trí.",
                    $saveLocation => "Đã bổ sung vị trí điểm danh lớp {$code}.",
                    default => "Bạn đã điểm danh lớp {$code}. Không cần gửi lại.",
                },
            ])->header('X-Attendance-Teacher', (string) $class->lecturer_id)
                ->header('X-Attendance-Students', (string) $student->id);
        });
    }

    private function distanceFromReference(array $location, object $session): ?int
    {
        if ($session->reference_latitude === null || $session->reference_longitude === null) {
            return null;
        }

        $latitude = deg2rad((float) $location['latitude']);
        $referenceLatitude = deg2rad((float) $session->reference_latitude);
        $longitudeDelta = deg2rad((float) $location['longitude'] - (float) $session->reference_longitude);
        $haversine = sin(($latitude - $referenceLatitude) / 2) ** 2
            + cos($latitude) * cos($referenceLatitude) * sin($longitudeDelta / 2) ** 2;

        return (int) round(2 * 6371000 * asin(sqrt(min(1, $haversine))));
    }

    public function saveJournal(Request $request, ?int $journal = null): JsonResponse
    {
        $data = $request->validate($this->journalRules());
        $this->validatePeriodSplit($data);

        $id = DB::transaction(fn () => $this->writeJournal($request, $data, $journal), attempts: 3);

        return response()->json(['id' => (string) $id], $journal === null ? 201 : 200);
    }

    private function journalRules(): array
    {
        return [
            'lessonId' => ['required', 'integer'],
            'topic' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string', 'max:15000'],
            'homework' => ['nullable', 'string', 'max:5000'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'periods' => ['required', 'integer', 'between:1,20'],
            'theoryPeriods' => ['sometimes', 'nullable', 'integer', 'between:0,20'],
            'practicePeriods' => ['sometimes', 'nullable', 'integer', 'between:0,20'],
            'headcount' => ['sometimes', 'nullable', 'integer', 'between:0,99999'],
            'confirmed' => ['sometimes', 'boolean'],
        ];
    }

    public function importJournals(Request $request, string $classCode): Response
    {
        $rules = [
            'rows' => ['required', 'array', 'min:1'],
            'rows.*.row' => ['required', 'integer', 'min:1'],
            'rows.*.journalId' => ['present', 'nullable', 'integer'],
        ];
        foreach ($this->journalRules() as $field => $fieldRules) {
            $rules["rows.*.$field"] = $fieldRules;
        }
        $rules['rows.*.lessonId'][] = 'distinct';
        $rows = $request->validate($rules)['rows'];
        $classId = $this->teacherClass($request, $classCode);
        foreach ($rows as $row) {
            $this->validatePeriodSplit($row, "Dòng {$row['row']}: ");
        }
        DB::transaction(function () use ($rows, $request, $classId) {
            foreach (collect($rows)->sortBy('lessonId') as $row) {
                $slot = $this->teacherLesson($request, $row['lessonId'], lock: true);
                abort_if((int) $slot->class_id !== $classId, 422, "Dòng {$row['row']}: buổi dạy không thuộc lớp đang nhập.");
                $id = DB::table('teaching_journals')->where('lesson_id', $slot->id)->value('id');
                abort_if((string) $id !== (string) $row['journalId'], 409, "Dòng {$row['row']}: nhật ký đã thay đổi. Hãy mở lại bản xem trước.");
                $this->writeJournal($request, $row, $id === null ? null : (int) $id);
            }
        }, attempts: 3);

        return response()->noContent();
    }

    private function validatePeriodSplit(array $data, string $prefix = ''): void
    {
        $theory = $data['theoryPeriods'] ?? null;
        $practice = $data['practicePeriods'] ?? null;
        if (($theory !== null || $practice !== null) &&
            ($theory === null || $practice === null || (int) $theory + (int) $practice !== (int) $data['periods'])) {
            throw ValidationException::withMessages([
                'periods' => $prefix.'ST LT và ST TH phải được cung cấp cùng nhau và cộng lại bằng số tiết.',
            ]);
        }
    }

    private function writeJournal(Request $request, array $data, ?int $journal): int
    {
        if ($journal !== null) {
            $existing = $this->teacherJournal($request, $journal);
            $this->teacherLesson($request, $existing->lesson_id);
        }
        $this->teacherLesson($request, $data['lessonId'], lock: true);
        $existingAtLesson = DB::table('teaching_journals')->where('lesson_id', $data['lessonId'])->lockForUpdate()->first();
        abort_if($existingAtLesson && (int) $existingAtLesson->id !== $journal, 409, 'Buổi học này đã có nhật ký.');

        $fields = [
            'lesson_id' => $data['lessonId'], 'topic_title' => $data['topic'],
            'actual_hours' => $data['periods'], 'teaching_content' => $data['content'],
            'student_feedback_notes' => $data['notes'] ?? null, 'homework' => $data['homework'] ?? null,
            'updated_at' => now(),
        ];
        if (array_key_exists('theoryPeriods', $data) || array_key_exists('practicePeriods', $data) ||
            ($existingAtLesson && (int) $existingAtLesson->actual_hours !== (int) $data['periods'])) {
            $fields['theory_periods'] = $data['theoryPeriods'] ?? null;
            $fields['practice_periods'] = $data['practicePeriods'] ?? null;
        }
        if (array_key_exists('headcount', $data)) {
            $fields['headcount'] = $data['headcount'];
        }
        if (array_key_exists('confirmed', $data)) {
            $fields['status'] = $data['confirmed'] ? 'submitted' : 'draft';
        }
        if ($journal !== null) {
            DB::table('teaching_journals')->where('id', $journal)->update($fields);

            return $journal;
        }

        return DB::table('teaching_journals')->insertGetId([
            ...$fields, 'lecturer_id' => $request->user()->id, 'created_at' => now(),
        ]);
    }

    public function deleteJournal(Request $request, int $journal): Response
    {
        DB::transaction(function () use ($request, $journal) {
            $this->teacherJournal($request, $journal);
            DB::table('teaching_journals')->where('id', $journal)->delete();
        });

        return response()->noContent();
    }

    public function saveGrade(Request $request, string $classCode, string $studentCode): Response
    {
        $data = $request->validate([
            'kind' => ['required', Rule::in(['process', 'exam'])],
            'value' => ['present', 'nullable', 'numeric', 'between:0,10', 'decimal:0,2'],
        ]);
        $classId = $this->teacherClass($request, $classCode);
        $membership = DB::table('class_students as members')->join('users', 'users.id', '=', 'members.student_id')
            ->where('members.class_id', $classId)->where('users.user_code', $studentCode)->value('members.id');
        abort_if(!$membership, 404, 'Sinh viên không thuộc lớp này.');

        DB::table('class_grades')->upsert([[
            'class_student_id' => $membership, $data['kind'] => $data['value'],
            'created_at' => now(), 'updated_at' => now(),
        ]], ['class_student_id'], [$data['kind'], 'updated_at']);

        return response()->noContent();
    }

    public function saveSettings(Request $request, string $classCode): Response
    {
        $data = $request->validate([
            'totalPeriods' => ['required', 'integer', 'between:1,999'],
            'threshold' => ['required', 'integer', 'between:1,100'],
            'includeExcused' => ['required', 'boolean'],
        ]);
        DB::table('classes')->where('id', $this->teacherClass($request, $classCode))->update([
            'attendance_total_periods' => $data['totalPeriods'], 'absence_threshold' => $data['threshold'],
            'count_excused_absences' => $data['includeExcused'], 'updated_at' => now(),
        ]);

        return response()->noContent();
    }

    private function teacherClass(Request $request, string $code): int
    {
        $id = DB::table('classes')->where('class_code', $code)->where('lecturer_id', $request->user()->id)->value('id');
        abort_if(!$id, 404, 'Không tìm thấy lớp được phân công.');

        return $id;
    }

    private function teacherLesson(Request $request, int $id, bool $lock = false): object
    {
        $lesson = DB::table('lessons')->where('id', $id)->where('status', '!=', 'cancelled')
            ->whereExists(DB::table('classes')->whereColumn('classes.id', 'lessons.class_id')->where('lecturer_id', $request->user()->id))
            ->when($lock, fn ($query) => $query->lockForUpdate())->first();
        abort_if(!$lesson, 404, 'Không tìm thấy buổi học thuộc lớp được phân công.');

        return $lesson;
    }

    private function teacherJournal(Request $request, int $id): object
    {
        $journal = DB::table('teaching_journals')->where('id', $id)
            ->where('lecturer_id', $request->user()->id)->lockForUpdate()->first();
        abort_if(!$journal, 404, 'Không tìm thấy nhật ký của bạn.');

        return $journal;
    }
}
