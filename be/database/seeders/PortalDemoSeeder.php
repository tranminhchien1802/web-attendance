<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class PortalDemoSeeder extends Seeder
{
    public function run(): void
    {
        $teachers = DB::table('users')->where('role', 'lecturer')
            ->whereIn('email', ['teacher@hcmute.edu.vn', 'teacher2@hcmute.edu.vn'])->pluck('id', 'user_code');
        $students = DB::table('users')->where('role', 'student')
            ->whereIn('email', ['student@hcmute.edu.vn', 'student2@hcmute.edu.vn'])->pluck('id', 'user_code');
        if ($teachers->isEmpty()) {
            return;
        }

        DB::transaction(function () use ($teachers, $students) {
            $now = now();
            $facultyId = DB::table('faculties')->where('faculty_code', 'FIT')
                ->orWhere('name', 'Khoa Công nghệ Thông tin')->value('id')
                ?? DB::table('faculties')->insertGetId([
                    'faculty_code' => 'FIT', 'name' => 'Khoa Công nghệ Thông tin',
                    'created_at' => $now, 'updated_at' => $now,
                ]);
            DB::table('users')->whereIn('id', $teachers->values()->merge($students->values()))
                ->whereNull('faculty_id')->update(['faculty_id' => $facultyId]);

            $monday = Carbon::today('Asia/Ho_Chi_Minh')->startOfWeek(Carbon::MONDAY);
            $year = $monday->month >= 8 ? $monday->year : $monday->year - 1;
            $fixtures = [
                ['WEB', 'WEB-01', 'Lập trình Web 1', 'GV-001', 'A1.302', [0, 4], 1, '08:00', '09:30', ['20124001', '20124002']],
                ['CSDL', 'CSDL-02', 'Cơ sở dữ liệu', 'GV-001', 'B2.204', [1], 3, '10:00', '11:30', ['20124001']],
                ['UI', 'UI-01', 'Thiết kế giao diện', 'GV-001', 'A2.201', [2], 1, '08:00', '09:30', ['20124001']],
                ['NET', 'NET-01', 'Mạng máy tính', 'GV-001', 'B3.102', [3], 3, '10:00', '11:30', ['20124002']],
                ['AI', 'AI-01', 'Nhập môn Trí tuệ nhân tạo', 'GV-002', 'A3.101', [2], 3, '10:00', '11:30', ['20124002']],
                ['ATTT', 'ATTT-01', 'An toàn thông tin', 'GV-002', 'B2.202', [4], 3, '10:00', '11:30', ['20124001']],
            ];

            foreach ($fixtures as [$subjectCode, $classCode, $name, $teacherCode, $room, $days, $shift, $start, $end, $memberCodes]) {
                $teacher = $teachers->get($teacherCode);
                if (!$teacher || DB::table('classes')->where('class_code', $classCode)->exists()) {
                    continue;
                }
                $subject = DB::table('subjects')->where('subject_code', $subjectCode)->value('id')
                    ?? DB::table('subjects')->insertGetId([
                        'subject_code' => $subjectCode, 'name' => $name, 'faculty_id' => $facultyId,
                        'credits' => 3, 'theory_hours' => 30, 'practical_hours' => 15,
                        'created_at' => $now, 'updated_at' => $now,
                    ]);
                $class = DB::table('classes')->insertGetId([
                    'class_code' => $classCode, 'subject_id' => $subject, 'lecturer_id' => $teacher,
                    'semester' => $monday->month >= 8 ? '1' : '2', 'academic_year' => $year.'-'.($year + 1),
                    'room_default' => $room, 'created_at' => $now, 'updated_at' => $now,
                ]);
                foreach ($memberCodes as $code) {
                    if ($students->has($code)) {
                        DB::table('class_students')->insert(['class_id' => $class, 'student_id' => $students[$code]]);
                    }
                }
                foreach ([-1, 0, 1, 2, 3] as $week) {
                    foreach ($days as $day) {
                        DB::table('lessons')->insert([
                            'class_id' => $class, 'lesson_date' => $monday->copy()->addWeeks($week)->addDays($day)->toDateString(),
                            'hours' => 2, 'room' => $room, 'shift_start' => $shift, 'shift_end' => $shift + 1,
                            'starts_at' => $start, 'ends_at' => $end, 'created_at' => $now, 'updated_at' => $now,
                        ]);
                    }
                }
            }
        });
    }
}
