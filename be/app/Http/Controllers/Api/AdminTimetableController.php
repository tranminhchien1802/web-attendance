<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Closure;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class AdminTimetableController extends Controller
{
    public function classes(Request $request): JsonResponse
    {
        $data = $request->validate(['facultyId' => ['required', 'integer', 'exists:faculties,id']]);
        $classes = DB::table('classes')
            ->join('subjects', 'subjects.id', '=', 'classes.subject_id')
            ->join('users', 'users.id', '=', 'classes.lecturer_id')
            ->where('subjects.faculty_id', $data['facultyId'])
            ->select('classes.id', 'classes.class_code as code', 'classes.room_default as room', 'subjects.name', 'users.name as teacher')
            ->selectSub(DB::table('class_students')->whereColumn('class_id', 'classes.id')->selectRaw('count(*)'), 'studentCount')
            ->orderBy('classes.class_code')
            ->get();

        return response()->json(['data' => $classes]);
    }

    public function lessons(int $class): JsonResponse
    {
        $this->findClass($class);
        $lessons = DB::table('lessons')->where('class_id', $class)
            ->orderBy('lesson_date')->orderBy('shift_start')->orderBy('id')
            ->select('lessons.*')
            ->selectRaw(
                'exists(select 1 from attendance_logs where lesson_id = lessons.id)
                or exists(select 1 from teaching_journals where lesson_id = lessons.id)
                or exists(select 1 from attendance_sessions where lesson_id = lessons.id and is_active = ? and expires_at > ?) as has_activity',
                [true, now()]
            )
            ->get()
            ->map(fn ($lesson) => [
                'id' => (int) $lesson->id,
                'date' => $lesson->lesson_date,
                'room' => $lesson->room,
                'startTime' => $lesson->starts_at ? substr($lesson->starts_at, 0, 5) : '',
                'endTime' => $lesson->ends_at ? substr($lesson->ends_at, 0, 5) : '',
                'shiftStart' => (int) $lesson->shift_start,
                'periods' => (int) $lesson->hours,
                'type' => $lesson->type,
                'status' => $lesson->status,
                'editable' => $lesson->status === 'scheduled' && !$lesson->has_activity,
            ]);

        return response()->json(['data' => $lessons])->header('Cache-Control', 'no-store');
    }

    public function store(Request $request, int $class): JsonResponse
    {
        $data = $this->fields($request);
        $id = $this->scheduleOn($data['lesson_date'], function () use ($data, $class) {
            $course = $this->findClass($class);
            $this->checkConflicts($data, $course, $course->lecturer_id);

            return DB::table('lessons')->insertGetId([
                ...$data, 'class_id' => $class, 'created_at' => now(), 'updated_at' => now(),
            ]);
        });

        return response()->json(['id' => $id], 201);
    }

    public function update(Request $request, int $lesson): Response
    {
        $data = $this->fields($request);
        $this->scheduleOn($data['lesson_date'], function () use ($data, $lesson) {
            $current = $this->editableLesson($lesson);
            $course = $this->findClass($current->class_id);
            $this->checkConflicts($data, $course, $current->actual_lecturer_id ?? $course->lecturer_id, $lesson);
            DB::table('lessons')->where('id', $lesson)->update([...$data, 'updated_at' => now()]);
        });

        return response()->noContent();
    }

    public function cancel(int $lesson): Response
    {
        DB::transaction(function () use ($lesson) {
            $this->editableLesson($lesson);
            DB::table('lessons')->where('id', $lesson)->update(['status' => 'cancelled', 'updated_at' => now()]);
        });

        return response()->noContent();
    }

    private function findClass(int $id): object
    {
        $class = DB::table('classes')->where('id', $id)->first();
        abort_if(!$class, 404, 'Không tìm thấy lớp học phần.');

        return $class;
    }

    private function editableLesson(int $id): object
    {
        $lesson = DB::table('lessons')->where('id', $id)->lockForUpdate()->first();
        abort_if(!$lesson, 404, 'Không tìm thấy buổi học.');
        $hasActivity = DB::table('attendance_logs')->where('lesson_id', $id)->exists()
            || DB::table('teaching_journals')->where('lesson_id', $id)->exists()
            || DB::table('attendance_sessions')->where('lesson_id', $id)->where('is_active', true)->where('expires_at', '>', now())->exists();
        abort_if($lesson->status !== 'scheduled' || $hasActivity, 409, 'Buổi học đã hủy hoặc đã có điểm danh, nhật ký hay phiên QR đang mở.');

        return $lesson;
    }

    private function fields(Request $request): array
    {
        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
            'room' => ['required', 'string', 'max:50'],
            'startTime' => ['required', 'date_format:H:i'],
            'endTime' => ['required', 'date_format:H:i'],
            'shiftStart' => ['required', 'integer', 'between:1,20'],
            'periods' => ['required', 'integer', 'between:1,20'],
            'type' => ['required', Rule::in(['regular', 'makeup'])],
        ]);
        if ($data['endTime'] <= $data['startTime']) {
            throw ValidationException::withMessages(['endTime' => 'Giờ kết thúc phải sau giờ bắt đầu.']);
        }
        $endShift = $data['shiftStart'] + $data['periods'] - 1;
        if ($endShift > 20) {
            throw ValidationException::withMessages(['periods' => 'Tiết kết thúc phải nằm trong khoảng 1 đến 20.']);
        }

        return [
            'lesson_date' => $data['date'],
            'room' => $data['room'],
            'starts_at' => $data['startTime'].':00',
            'ends_at' => $data['endTime'].':00',
            'shift_start' => $data['shiftStart'],
            'shift_end' => $endShift,
            'hours' => $data['periods'],
            'type' => $data['type'],
        ];
    }

    private function scheduleOn(string $date, Closure $action): mixed
    {
        try {
            return Cache::lock('timetable:'.$date, 15)->block(5, fn () => DB::transaction($action, attempts: 3));
        } catch (LockTimeoutException) {
            abort(409, 'Lịch ngày này đang được cập nhật. Vui lòng thử lại.');
        }
    }

    private function checkConflicts(array $data, object $class, int $teacher, ?int $except = null): void
    {
        $conflict = DB::table('lessons as slots')->join('classes', 'classes.id', '=', 'slots.class_id')
            ->where('slots.lesson_date', $data['lesson_date'])->where('slots.status', '!=', 'cancelled')
            ->when($except !== null, fn ($query) => $query->where('slots.id', '!=', $except))
            ->where(function ($query) use ($data) {
                $query->where(fn ($time) => $time->where('slots.starts_at', '<', $data['ends_at'])->where('slots.ends_at', '>', $data['starts_at']))
                    ->orWhere(fn ($shift) => $shift->where(fn ($missing) => $missing->whereNull('slots.starts_at')->orWhereNull('slots.ends_at'))
                        ->where('slots.shift_start', '<=', $data['shift_end'])->where('slots.shift_end', '>=', $data['shift_start']));
            })
            ->where(function ($query) use ($class, $teacher, $data) {
                $query->where('slots.class_id', $class->id)
                    ->orWhereRaw('coalesce(slots.actual_lecturer_id, classes.lecturer_id) = ?', [$teacher])
                    ->orWhereRaw('lower(slots.room) = lower(?)', [$data['room']])
                    ->orWhereExists(DB::table('class_students as occupied')
                        ->join('class_students as selected', 'selected.student_id', '=', 'occupied.student_id')
                        ->whereColumn('occupied.class_id', 'slots.class_id')
                        ->where('selected.class_id', $class->id));
            })
            ->orderBy('slots.id')->first(['classes.class_code']);
        abort_if($conflict, 409, "Trùng giờ với lớp {$conflict?->class_code} do lớp, giảng viên, sinh viên hoặc phòng đã có lịch.");
    }
}
