<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class CampusScaleSeeder extends Seeder
{
    private const CLASS_SIZES = [30, 36, 42, 48, 54, 60];

    private const ORIGINAL_CLASSES = ['WEB-01', 'CSDL-02', 'UI-01', 'NET-01', 'AI-01', 'ATTT-01'];

    private const ORIGINAL_SUBJECTS = ['WEB', 'CSDL', 'UI', 'NET', 'AI', 'ATTT'];

    private const CATALOG = [
        'FIT' => ['Khoa Công nghệ Thông tin', 'Kỹ thuật phần mềm', ['Lập trình Web 1', 'Cơ sở dữ liệu', 'Thiết kế giao diện', 'Mạng máy tính', 'Nhập môn Trí tuệ nhân tạo', 'An toàn thông tin']],
        'FME' => ['Khoa Cơ khí', 'Công nghệ chế tạo máy', ['Vẽ kỹ thuật', 'Cơ học ứng dụng', 'Dung sai và đo lường', 'Kỹ thuật CAD/CAM', 'Công nghệ gia công', 'Thí nghiệm vật liệu']],
        'FEE' => ['Khoa Điện và Điện tử', 'Kỹ thuật điện', ['Mạch điện', 'Điện tử tương tự', 'Vi điều khiển', 'Máy điện', 'Kỹ thuật điều khiển', 'Hệ thống cung cấp điện']],
        'FCE' => ['Khoa Xây dựng', 'Kỹ thuật xây dựng', ['Cơ học kết cấu', 'Vật liệu xây dựng', 'Trắc địa', 'Kết cấu bê tông', 'Tổ chức thi công', 'Mô hình thông tin công trình']],
        'FCT' => ['Khoa Công nghệ Hóa học và Thực phẩm', 'Công nghệ thực phẩm', ['Hóa phân tích', 'Vi sinh thực phẩm', 'Hóa sinh', 'Kỹ thuật chế biến', 'An toàn thực phẩm', 'Phân tích cảm quan']],
        'FBA' => ['Khoa Kinh tế', 'Quản trị kinh doanh', ['Kinh tế vi mô', 'Nguyên lý kế toán', 'Marketing căn bản', 'Quản trị vận hành', 'Thương mại điện tử', 'Phân tích tài chính']],
        'FFL' => ['Khoa Ngoại ngữ', 'Ngôn ngữ Anh', ['Ngữ âm tiếng Anh', 'Đọc học thuật', 'Kỹ năng viết', 'Giao tiếp liên văn hóa', 'Biên dịch', 'Tiếng Anh thương mại']],
        'FVE' => ['Khoa Công nghệ May và Thời trang', 'Thiết kế thời trang', ['Vật liệu dệt may', 'Vẽ thời trang', 'Thiết kế rập', 'Kỹ thuật may', 'Thiết kế bộ sưu tập', 'Quản lý chất lượng may']],
        'FAT' => ['Khoa Cơ khí Động lực', 'Công nghệ kỹ thuật ô tô', ['Kết cấu ô tô', 'Động cơ đốt trong', 'Điện ô tô', 'Chẩn đoán kỹ thuật', 'Xe điện và hybrid', 'Thực hành bảo dưỡng']],
        'FAS' => ['Khoa Khoa học Ứng dụng', 'Vật lý kỹ thuật', ['Toán ứng dụng', 'Xác suất thống kê', 'Vật lý đại cương', 'Phương pháp số', 'Quang học ứng dụng', 'Phân tích dữ liệu thí nghiệm']],
    ];

    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('CampusScaleSeeder chỉ dùng cho môi trường local hoặc testing.');
        }

        $this->call(PortalDemoSeeder::class);
        $password = Hash::make(Str::random(48));
        $today = Carbon::today('Asia/Ho_Chi_Minh');

        DB::transaction(function () use ($password, $today) {
            foreach (self::CATALOG as $code => [$faculty, $major, $subjects]) {
                $facultyId = $this->faculty($code, $faculty);
                $staff = $this->people($facultyId, $code, $major, User::ROLE_LECTURER, 6, $password);
                $students = $this->people($facultyId, $code, $major, User::ROLE_STUDENT, 120, $password);
                $offset = 0;

                foreach ($subjects as $index => $name) {
                    $class = $this->course($code, $facultyId, $index, $name, $staff[$index], $today);
                    $size = self::CLASS_SIZES[$index];
                    $members = $this->enroll($class->id, $students, $offset, $size);
                    $lessons = $this->schedule($class, $index, $today);
                    $this->history($class, $name, $members, $lessons, $today);
                    $offset += $size;
                }
            }
        }, attempts: 3);
    }

    private function faculty(string $code, string $name): int
    {
        return DB::table('faculties')->where('faculty_code', $code)->value('id')
            ?? DB::table('faculties')->insertGetId([
                'faculty_code' => $code, 'name' => $name, 'created_at' => now(), 'updated_at' => now(),
            ]);
    }

    private function people(int $faculty, string $code, string $major, string $role, int $count, string $password): array
    {
        $teacher = $role === User::ROLE_LECTURER;
        $original = $teacher ? ['GV-001', 'GV-002'] : ['20124001', '20124002'];
        $baseline = $code === 'FIT'
            ? DB::table('users')->where('faculty_id', $faculty)->where('role', $role)->whereIn('user_code', $original)->pluck('id', 'user_code')
            : collect();
        $codes = [];
        $rows = [];
        $now = now();

        for ($index = 0; $index < $count; $index++) {
            if (isset($original[$index]) && $baseline->has($original[$index])) {
                $codes[] = $original[$index];

                continue;
            }

            $personCode = sprintf('%s-%s-%03d', $teacher ? 'GV' : 'SV', $code, $index + 1);
            $codes[] = $personCode;
            $rows[] = [
                'user_code' => $personCode, 'name' => $this->name($code, $index, $teacher),
                'email' => strtolower($personCode).'@campus.example.test', 'password' => $password,
                'gender' => $index % 2 === 0 ? 'female' : 'male', 'role' => $role,
                'faculty_id' => $faculty, 'department' => $major, 'major' => $major, 'is_active' => true,
                'created_at' => $now, 'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 250) as $chunk) {
            DB::table('users')->insertOrIgnore($chunk);
        }
        $ids = DB::table('users')->where('faculty_id', $faculty)->where('role', $role)->whereIn('user_code', $codes)->pluck('id', 'user_code');

        return array_map(fn (string $personCode): int => $ids->get($personCode)
            ?? throw new RuntimeException("Tài khoản {$personCode} trùng mã hoặc không thuộc khoa {$code}."), $codes);
    }

    private function name(string $faculty, int $index, bool $teacher): string
    {
        $families = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý'];
        $female = ['Mai Anh', 'Khánh Linh', 'Bảo Ngọc', 'Thanh Trúc', 'Minh Châu', 'Thảo Nguyên', 'Thu Hà', 'Hoài An'];
        $male = ['Minh Khang', 'Đức Anh', 'Hoàng Nam', 'Gia Huy', 'Nhật Minh', 'Quang Vinh', 'Bảo Long', 'Quốc Khánh'];
        $given = $index % 2 === 0 ? $female : $male;
        $shift = array_search($faculty, array_keys(self::CATALOG), true) + ($teacher ? 17 : 0);

        return $families[($index + $shift) % count($families)].' '.$given[(intdiv($index, 2) + $shift) % count($given)];
    }

    private function course(string $faculty, int $facultyId, int $index, string $name, int $teacher, Carbon $today): object
    {
        $code = $faculty === 'FIT' ? self::ORIGINAL_CLASSES[$index] : sprintf('%s-CLS-%02d', $faculty, $index + 1);
        $subjectCode = $faculty === 'FIT' ? self::ORIGINAL_SUBJECTS[$index] : sprintf('%s-HP%02d', $faculty, $index + 1);
        $existing = DB::table('classes')->where('class_code', $code)->lockForUpdate()->first();
        if ($existing) {
            if (! DB::table('subjects')->where('id', $existing->subject_id)->where('faculty_id', $facultyId)->exists()) {
                throw new RuntimeException("Lớp {$code} đang thuộc khoa khác.");
            }

            return $existing;
        }

        $now = now();
        $subject = DB::table('subjects')->where('subject_code', $subjectCode)->where('faculty_id', $facultyId)->value('id')
            ?? DB::table('subjects')->insertGetId([
                'subject_code' => $subjectCode, 'name' => $name, 'faculty_id' => $facultyId,
                'credits' => 3, 'theory_hours' => 30, 'practical_hours' => 15,
                'created_at' => $now, 'updated_at' => $now,
            ]);
        $year = $today->month >= 8 ? $today->year : $today->year - 1;
        $id = DB::table('classes')->insertGetId([
            'class_code' => $code, 'subject_id' => $subject, 'lecturer_id' => $teacher,
            'room_default' => $faculty.'.'.(301 + $index), 'semester' => $today->month >= 8 ? '1' : '2',
            'academic_year' => $year.'-'.($year + 1), 'created_at' => $now, 'updated_at' => $now,
        ]);

        return DB::table('classes')->where('id', $id)->first();
    }

    private function enroll(int $class, array $students, int $offset, int $target): Collection
    {
        $query = DB::table('class_students')->where('class_id', $class);
        $existing = (clone $query)->pluck('student_id')->all();
        if (count($existing) > 60) {
            throw new RuntimeException("Lớp ID {$class} đã có hơn 60 sinh viên. Seeder không thay đổi dữ liệu hiện có.");
        }
        $eligible = [...array_slice($students, $offset % count($students)), ...array_slice($students, 0, $offset % count($students))];
        $missing = array_slice(array_values(array_diff($eligible, $existing)), 0, max(0, $target - count($existing)));
        if ($missing) {
            DB::table('class_students')->insertOrIgnore(array_map(
                fn (int $student) => ['class_id' => $class, 'student_id' => $student],
                $missing,
            ));
        }

        return $query->whereIn('student_id', $students)->orderBy('student_id')->get(['id', 'student_id']);
    }

    private function schedule(object $class, int $index, Carbon $today): Collection
    {
        $query = DB::table('lessons')->where('class_id', $class->id)->orderBy('lesson_date')->orderBy('shift_start');
        $lessons = (clone $query)->get();
        if ($lessons->count() >= 10) {
            return $lessons;
        }

        $template = $lessons->first();
        $weekday = $template ? Carbon::parse($template->lesson_date)->dayOfWeekIso - 1 : $index;
        $shift = $template->shift_start ?? [1, 3, 7][$index % 3];
        $start = $template->starts_at ?? ['08:00', '10:00', '13:00'][$index % 3];
        $end = $template->ends_at ?? ['09:30', '11:30', '14:30'][$index % 3];
        $occupied = $lessons->mapWithKeys(fn ($row) => [$row->lesson_date.'|'.$row->shift_start => true]);
        $monday = $today->copy()->startOfWeek(Carbon::MONDAY);
        $now = now();
        $new = [];

        for ($week = -5; count($new) + $lessons->count() < 10; $week++) {
            $date = $monday->copy()->addWeeks($week)->addDays($weekday)->toDateString();
            if ($occupied->has($date.'|'.$shift)) {
                continue;
            }
            $new[] = [
                'class_id' => $class->id, 'lesson_date' => $date, 'hours' => 2,
                'room' => $template->room ?? $class->room_default,
                'shift_start' => $shift, 'shift_end' => $template->shift_end ?? $shift + 1,
                'starts_at' => $start, 'ends_at' => $end, 'created_at' => $now, 'updated_at' => $now,
            ];
        }
        DB::table('lessons')->insert($new);

        return $query->get();
    }

    private function history(object $class, string $subject, Collection $members, Collection $lessons, Carbon $today): void
    {
        $past = $lessons->filter(fn ($lesson) => $lesson->lesson_date < $today->toDateString() && $lesson->status !== 'cancelled')->take(3);
        $logs = [];
        $journals = [];
        foreach ($past->values() as $index => $lesson) {
            $timestamp = Carbon::parse($lesson->lesson_date.' '.($lesson->starts_at ?? '08:00'), 'Asia/Ho_Chi_Minh')->utc();
            foreach ($members as $member) {
                $score = ($member->student_id * 7 + $lesson->id * 3) % 29;
                $status = match ($score) {
                    0, 1, 2 => 'absent_no_permission',
                    3, 4 => 'absent_permission',
                    5, 6 => 'late',
                    default => 'present',
                };
                $logs[] = [
                    'lesson_id' => $lesson->id, 'student_id' => $member->student_id, 'status' => $status,
                    'method' => 'manual', 'checked_at' => $timestamp, 'created_at' => $timestamp, 'updated_at' => $timestamp,
                ];
            }
            if ($index < 2) {
                $journals[] = [
                    'lesson_id' => $lesson->id, 'lecturer_id' => $class->lecturer_id,
                    'topic_title' => $subject.' — '.['Kiến thức nền tảng', 'Thực hành có hướng dẫn'][$index],
                    'teaching_content' => 'Giảng viên trình bày nội dung, hướng dẫn làm bài và giải đáp thắc mắc.',
                    'homework' => 'Hoàn thành bài tập của buổi học và chuẩn bị nội dung tiếp theo.',
                    'actual_hours' => $lesson->hours, 'status' => 'submitted', 'created_at' => $timestamp, 'updated_at' => $timestamp,
                ];
            }
        }
        foreach (array_chunk($logs, 250) as $chunk) {
            DB::table('attendance_logs')->insertOrIgnore($chunk);
        }
        if ($journals) {
            DB::table('teaching_journals')->insertOrIgnore($journals);
        }

        $now = now();
        $grades = $members->filter(fn ($member) => $member->id % 5 !== 0)->map(fn ($member) => [
            'class_student_id' => $member->id,
            'process' => (50 + ($member->id * 7) % 51) / 10,
            'exam' => $member->id % 3 === 0 ? null : (45 + ($member->id * 11) % 56) / 10,
            'created_at' => $now, 'updated_at' => $now,
        ])->values()->all();
        if ($grades) {
            DB::table('class_grades')->insertOrIgnore($grades);
        }
    }
}
