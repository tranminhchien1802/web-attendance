<?php

namespace Database\Seeders;

use App\Models\AttendanceLog;
use App\Models\AttendanceSession;
use App\Models\CourseClass;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Lesson;
use App\Models\Notification;
use App\Models\Subject;
use App\Models\TeachingEvidence;
use App\Models\TeachingJournal;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $now = now();
        $today = $now->toDateString();
        $defaultPassword = Hash::make('123456');

        // 1. KHOA (4 KHOA) & BỘ MÔN (6 BỘ MÔN)
        $fit  = Faculty::updateOrCreate(['faculty_code' => 'FIT'],  ['name' => 'Khoa Công nghệ Thông tin', 'description' => 'Tòa nhà Trung tâm - Khu A', 'is_active' => true]);
        $fme  = Faculty::updateOrCreate(['faculty_code' => 'FME'],  ['name' => 'Khoa Cơ khí Chế tạo máy',  'description' => 'Xưởng Thực hành - Khu B',  'is_active' => true]);
        $feee = Faculty::updateOrCreate(['faculty_code' => 'FEEE'], ['name' => 'Khoa Điện - Điện tử',       'description' => 'Khu Thí nghiệm - Khu C',   'is_active' => true]);
        $fba  = Faculty::updateOrCreate(['faculty_code' => 'FBA'],  ['name' => 'Khoa Kinh tế',              'description' => 'Giảng đường - Khu D',      'is_active' => true]);

        $deptSpecs = [
            ['faculty_id' => $fit->id,  'department_code' => 'CNPM', 'name' => 'Bộ môn Công nghệ Phần mềm',        'description' => 'Chuyên ngành Kỹ thuật Phần mềm'],
            ['faculty_id' => $fit->id,  'department_code' => 'HTTT', 'name' => 'Bộ môn Hệ thống Thông tin',        'description' => 'Chuyên ngành Hệ thống Thông tin'],
            ['faculty_id' => $fit->id,  'department_code' => 'MMT',  'name' => 'Bộ môn Mạng và An toàn Thông tin', 'description' => 'Chuyên ngành An toàn Thông tin'],
            ['faculty_id' => $fme->id,  'department_code' => 'CNCT', 'name' => 'Bộ môn Công nghệ Chế tạo máy',     'description' => 'Chuyên ngành Cơ khí Chế tạo'],
            ['faculty_id' => $feee->id, 'department_code' => 'TDH',  'name' => 'Bộ môn Tự động hóa',               'description' => 'Chuyên ngành Điều khiển & Tự động hóa'],
            ['faculty_id' => $fba->id,  'department_code' => 'QTKD', 'name' => 'Bộ môn Quản trị Kinh doanh',       'description' => 'Chuyên ngành Quản trị Kinh doanh'],
        ];

        $departments = [];
        foreach ($deptSpecs as $d) {
            $departments[$d['department_code']] = Department::updateOrCreate(
                ['department_code' => $d['department_code']],
                [...$d, 'is_active' => true]
            );
        }

        // 2. TÀI KHOẢN TEST CHÍNH (Mật khẩu chung: 123456)
        $coreUsers = [
            ['email' => 'admin@hcmute.edu.vn',    'user_code' => 'ADMIN001', 'name' => 'Admin HCMUTE',     'phone' => '0901000001', 'gender' => 'male',   'role' => User::ROLE_ADMIN,    'faculty_id' => null,      'department_id' => null],
            ['email' => 'teacher@hcmute.edu.vn',  'user_code' => 'GV-001',   'name' => 'ThS. Trần Thị B',  'phone' => '0901000002', 'gender' => 'female', 'role' => User::ROLE_LECTURER, 'faculty_id' => $fit->id,  'department_id' => $departments['CNPM']->id],
            ['email' => 'teacher2@hcmute.edu.vn', 'user_code' => 'GV-002',   'name' => 'TS. Phạm Minh C',  'phone' => '0901000003', 'gender' => 'male',   'role' => User::ROLE_LECTURER, 'faculty_id' => $fit->id,  'department_id' => $departments['HTTT']->id],
            ['email' => 'teacher3@hcmute.edu.vn', 'user_code' => 'GV-003',   'name' => 'TS. Lê Hoàng Nam', 'phone' => '0901000004', 'gender' => 'male',   'role' => User::ROLE_LECTURER, 'faculty_id' => $fme->id,  'department_id' => $departments['CNCT']->id],
            ['email' => 'student@hcmute.edu.vn',  'user_code' => '20124001', 'name' => 'Nguyễn Văn A',     'phone' => '0902000001', 'gender' => 'male',   'role' => User::ROLE_STUDENT,  'faculty_id' => $fit->id,  'department_id' => null],
            ['email' => 'student2@hcmute.edu.vn', 'user_code' => '20124002', 'name' => 'Lê Thị Lan',       'phone' => '0902000002', 'gender' => 'female', 'role' => User::ROLE_STUDENT,  'faculty_id' => $fit->id,  'department_id' => null],
            ['email' => 'student3@hcmute.edu.vn', 'user_code' => '20124003', 'name' => 'Phạm Hoàng Dũng',  'phone' => '0902000003', 'gender' => 'male',   'role' => User::ROLE_STUDENT,  'faculty_id' => $fit->id,  'department_id' => null],
        ];

        $core = [];
        foreach ($coreUsers as $u) {
            $core[$u['email']] = User::updateOrCreate(
                ['user_code' => $u['user_code']],
                [...$u, 'password' => $defaultPassword, 'is_active' => true]
            );
        }

        // 3. SINH HÀNG LOẠT 100 GIẢNG VIÊN & 2.000 SINH VIÊN
        $lastNames  = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương'];
        $middleMale = ['Văn', 'Minh', 'Hoàng', 'Quốc', 'Thanh', 'Đức', 'Anh', 'Tuấn', 'Hữu', 'Gia'];
        $middleFem  = ['Thị', 'Ngọc', 'Thu', 'Kim', 'Thanh', 'Phương', 'Thùy', 'Mỹ', 'Bảo', 'Khánh'];
        $firstMale  = ['An', 'Bình', 'Cường', 'Dũng', 'Huy', 'Khang', 'Khoa', 'Long', 'Nam', 'Phúc', 'Quân', 'Tài', 'Thịnh', 'Trung', 'Vinh'];
        $firstFem   = ['Anh', 'Chi', 'Dung', 'Hà', 'Hương', 'Lan', 'Linh', 'Mai', 'My', 'Ngân', 'Nhi', 'Phương', 'Thảo', 'Trang', 'Vy'];

        $deptList = array_values($departments);
        $facultyIds = [$fit->id, $fme->id, $feee->id, $fba->id];

        $bulkLecturers = [];
        for ($i = 4; $i <= 100; $i++) {
            $isMale = $i % 2 === 1;
            $fullName = $lastNames[$i % count($lastNames)] . ' '
                . ($isMale ? $middleMale[$i % count($middleMale)] : $middleFem[$i % count($middleFem)]) . ' '
                . ($isMale ? $firstMale[($i * 3) % count($firstMale)] : $firstFem[($i * 3) % count($firstFem)]);
            $dept = $deptList[$i % count($deptList)];
            $code = 'GV-' . str_pad((string) $i, 3, '0', STR_PAD_LEFT);

            $bulkLecturers[] = [
                'user_code'     => $code,
                'name'          => $fullName,
                'email'         => 'gv' . str_pad((string) $i, 3, '0', STR_PAD_LEFT) . '@hcmute.edu.vn',
                'password'      => $defaultPassword,
                'phone'         => '091' . str_pad((string) $i, 7, '0', STR_PAD_LEFT),
                'gender'        => $isMale ? 'male' : 'female',
                'role'          => User::ROLE_LECTURER,
                'faculty_id'    => $dept->faculty_id,
                'department_id' => $dept->id,
                'is_active'     => $i % 25 !== 0,
                'created_at'    => $now,
                'updated_at'    => $now,
            ];
        }
        DB::table('users')->insertOrIgnore($bulkLecturers);

        $bulkStudents = [];
        for ($i = 4; $i <= 2000; $i++) {
            $isMale = $i % 2 === 0;
            $fullName = $lastNames[($i * 7) % count($lastNames)] . ' '
                . ($isMale ? $middleMale[($i * 3) % count($middleMale)] : $middleFem[($i * 5) % count($middleFem)]) . ' '
                . ($isMale ? $firstMale[($i * 11) % count($firstMale)] : $firstFem[($i * 13) % count($firstFem)]);
            $mssv = (string) (24810000 + $i);

            $bulkStudents[] = [
                'user_code'     => $mssv,
                'name'          => $fullName,
                'email'         => $mssv . '@student.hcmute.edu.vn',
                'password'      => $defaultPassword,
                'phone'         => '098' . str_pad((string) $i, 7, '0', STR_PAD_LEFT),
                'gender'        => $isMale ? 'male' : 'female',
                'role'          => User::ROLE_STUDENT,
                'faculty_id'    => $facultyIds[$i % count($facultyIds)],
                'department_id' => null,
                'is_active'     => $i % 100 !== 0,
                'created_at'    => $now,
                'updated_at'    => $now,
            ];
        }
        foreach (array_chunk($bulkStudents, 500) as $chunk) {
            DB::table('users')->insertOrIgnore($chunk);
        }

        // 4. DANH MỤC 8 MÔN HỌC PHỦ ĐỦ 4 KHOA
        $subjects = [
            'INT101' => Subject::updateOrCreate(['subject_code' => 'INT101'], ['name' => 'Lập trình Web nâng cao',       'faculty_id' => $fit->id,  'department_id' => $departments['CNPM']->id, 'credits' => 3, 'theory_hours' => 30, 'practical_hours' => 15]),
            'INT102' => Subject::updateOrCreate(['subject_code' => 'INT102'], ['name' => 'Hệ quản trị Cơ sở dữ liệu',   'faculty_id' => $fit->id,  'department_id' => $departments['HTTT']->id, 'credits' => 3, 'theory_hours' => 30, 'practical_hours' => 15]),
            'INT103' => Subject::updateOrCreate(['subject_code' => 'INT103'], ['name' => 'Công nghệ Phần mềm',           'faculty_id' => $fit->id,  'department_id' => $departments['CNPM']->id, 'credits' => 3, 'theory_hours' => 45, 'practical_hours' => 0]),
            'INT104' => Subject::updateOrCreate(['subject_code' => 'INT104'], ['name' => 'An toàn Mạng & Bảo mật Web',   'faculty_id' => $fit->id,  'department_id' => $departments['MMT']->id,  'credits' => 3, 'theory_hours' => 30, 'practical_hours' => 15]),
            'MECH201'=> Subject::updateOrCreate(['subject_code' => 'MECH201'],['name' => 'Công nghệ Chế tạo máy 1',      'faculty_id' => $fme->id,  'department_id' => $departments['CNCT']->id, 'credits' => 3, 'theory_hours' => 45, 'practical_hours' => 0]),
            'ELEC301'=> Subject::updateOrCreate(['subject_code' => 'ELEC301'],['name' => 'Điều khiển Tự động & PLC',     'faculty_id' => $feee->id, 'department_id' => $departments['TDH']->id,  'credits' => 4, 'theory_hours' => 45, 'practical_hours' => 15]),
            'ECON401'=> Subject::updateOrCreate(['subject_code' => 'ECON401'],['name' => 'Quản trị Dự án Doanh nghiệp',  'faculty_id' => $fba->id,  'department_id' => $departments['QTKD']->id, 'credits' => 3, 'theory_hours' => 45, 'practical_hours' => 0]),
        ];

        $gv1 = $core['teacher@hcmute.edu.vn'];
        $gv2 = $core['teacher2@hcmute.edu.vn'];
        $gv3 = $core['teacher3@hcmute.edu.vn'];

        // 5. 6 LỚP HỌC PHẦN ĐA DẠNG HỌC KỲ, GIẢNG VIÊN & PHÒNG HỌC
        $classes = [
            'c1' => CourseClass::updateOrCreate(['class_code' => 'LHP_INT101_01'],  ['subject_id' => $subjects['INT101']->id,  'lecturer_id' => $gv1->id, 'semester' => 'HK1', 'academic_year' => '2026-2027', 'room_default' => 'A1-305']),
            'c2' => CourseClass::updateOrCreate(['class_code' => 'LHP_INT102_01'],  ['subject_id' => $subjects['INT102']->id,  'lecturer_id' => $gv2->id, 'semester' => 'HK1', 'academic_year' => '2026-2027', 'room_default' => 'A2-201']),
            'c3' => CourseClass::updateOrCreate(['class_code' => 'LHP_INT103_01'],  ['subject_id' => $subjects['INT103']->id,  'lecturer_id' => $gv1->id, 'semester' => 'HK1', 'academic_year' => '2026-2027', 'room_default' => 'A1-402']),
            'c4' => CourseClass::updateOrCreate(['class_code' => 'LHP_INT104_01'],  ['subject_id' => $subjects['INT104']->id,  'lecturer_id' => $gv2->id, 'semester' => 'HK1', 'academic_year' => '2026-2027', 'room_default' => 'B2-404']),
            'c5' => CourseClass::updateOrCreate(['class_code' => 'LHP_MECH201_01'], ['subject_id' => $subjects['MECH201']->id, 'lecturer_id' => $gv3->id, 'semester' => 'HK1', 'academic_year' => '2026-2027', 'room_default' => 'B1-102']),
            'c6' => CourseClass::updateOrCreate(['class_code' => 'LHP_INT101_OLD'],['subject_id' => $subjects['INT101']->id,  'lecturer_id' => $gv1->id, 'semester' => 'HK2', 'academic_year' => '2025-2026', 'room_default' => 'C1-202']),
        ];

        $sv1 = $core['student@hcmute.edu.vn'];
        $sv2 = $core['student2@hcmute.edu.vn'];

        $poolStudents = User::where('role', User::ROLE_STUDENT)
            ->whereNotIn('email', ['student@hcmute.edu.vn', 'student2@hcmute.edu.vn', 'student3@hcmute.edu.vn'])
            ->orderBy('id')
            ->limit(150)
            ->pluck('id')
            ->toArray();

        // Lớp 1 (LHP_INT101_01): 45 SV (có SV1, SV2; KHÔNG có SV3 để test lỗi 403 ngoài lớp)
        $c1Students = array_merge([$sv1->id, $sv2->id], array_slice($poolStudents, 0, 43));
        $classes['c1']->students()->syncWithoutDetaching(array_fill_keys($c1Students, ['joined_at' => $now]));

        // Lớp 2 (LHP_INT102_01): 40 SV (có SV1, SV2 để SV xem nhiều môn trên Dashboard)
        $c2Students = array_merge([$sv1->id, $sv2->id], array_slice($poolStudents, 43, 38));
        $classes['c2']->students()->syncWithoutDetaching(array_fill_keys($c2Students, ['joined_at' => $now]));

        // Lớp 3, 4, 5: mỗi lớp 35 SV
        $classes['c3']->students()->syncWithoutDetaching(array_fill_keys(array_merge([$sv1->id], array_slice($poolStudents, 81, 34)), ['joined_at' => $now]));
        $classes['c4']->students()->syncWithoutDetaching(array_fill_keys(array_slice($poolStudents, 10, 35), ['joined_at' => $now]));
        $classes['c5']->students()->syncWithoutDetaching(array_fill_keys(array_slice($poolStudents, 50, 35), ['joined_at' => $now]));

        // 6. LỊCH BUỔI HỌC ĐA DẠNG PHÒNG, CA HỌC, LOẠI BUỔI & TRẠNG THÁI
        $c1LessonsPlan = [
            1 => ['date' => $now->copy()->subDays(28)->toDateString(), 'room' => 'A1-305', 's' => 1, 'e' => 3, 'type' => 'regular', 'status' => 'completed'],
            2 => ['date' => $now->copy()->subDays(21)->toDateString(), 'room' => 'A1-305', 's' => 1, 'e' => 3, 'type' => 'regular', 'status' => 'completed'],
            3 => ['date' => $now->copy()->subDays(14)->toDateString(), 'room' => 'B2-404', 's' => 4, 'e' => 6, 'type' => 'makeup',  'status' => 'completed'], // Dạy bù đổi phòng
            4 => ['date' => $now->copy()->subDays(7)->toDateString(),  'room' => 'A1-305', 's' => 1, 'e' => 3, 'type' => 'regular', 'status' => 'completed'],
            5 => ['date' => $today,                                   'room' => 'A1-305', 's' => 1, 'e' => 3, 'type' => 'regular', 'status' => 'scheduled'], // Hôm nay: test QR & Sổ đầu bài
            6 => ['date' => $now->copy()->addDays(7)->toDateString(),  'room' => 'A1-305', 's' => 1, 'e' => 3, 'type' => 'regular', 'status' => 'cancelled'], // Đã hủy
        ];

        $c1Lessons = [];
        foreach ($c1LessonsPlan as $num => $p) {
            $c1Lessons[$num] = Lesson::updateOrCreate(
                ['class_id' => $classes['c1']->id, 'lesson_number' => $num],
                [
                    'hours'              => 3,
                    'room'               => $p['room'],
                    'lesson_date'        => $p['date'],
                    'shift_start'        => $p['s'],
                    'shift_end'          => $p['e'],
                    'type'               => $p['type'],
                    'actual_lecturer_id' => $num === 3 ? $gv2->id : null, // Buổi 3 có GV dạy thay
                    'status'             => $p['status'],
                ]
            );
        }

        // Tạo thêm buổi học cho 4 lớp còn lại ở nhiều phòng & ca khác nhau
        $otherPlans = [
            ['class' => $classes['c2'], 'rooms' => ['A2-201', 'B1-102', 'A2-201'], 's' => 4, 'e' => 6],
            ['class' => $classes['c3'], 'rooms' => ['A1-402', 'A1-402', 'C1-202'], 's' => 7, 'e' => 9],
            ['class' => $classes['c4'], 'rooms' => ['B2-404', 'B2-404', 'D1-105'], 's' => 10,'e' => 12],
            ['class' => $classes['c5'], 'rooms' => ['B1-102', 'B1-102', 'B1-102'], 's' => 1, 'e' => 3],
        ];

        $extraLessons = [];
        foreach ($otherPlans as $idx => $plan) {
            foreach ([1, 2, 3] as $num) {
                $isTodayLesson = ($num === 3 && $idx < 2);
                $lesson = Lesson::updateOrCreate(
                    ['class_id' => $plan['class']->id, 'lesson_number' => $num],
                    [
                        'hours'       => 3,
                        'room'        => $plan['rooms'][$num - 1],
                        'lesson_date' => $isTodayLesson ? $today : $now->copy()->subDays((4 - $num) * 7)->toDateString(),
                        'shift_start' => $plan['s'],
                        'shift_end'   => $plan['e'],
                        'type'        => 'regular',
                        'status'      => $isTodayLesson ? 'scheduled' : 'completed',
                    ]
                );
                $extraLessons[] = $lesson;
            }
        }

        // 7. ĐIỂM DANH CHI TIẾT (ĐỦ 3 MỨC CẢNH BÁO: <10%, 10%-<20%, >=20%)
        // Lớp LHP_INT101_01 (45 tiết):
        // - SV1 (20124001): Vắng 0/45 tiết (0%) Đủ điều kiện
        // - SV2 (20124002): Vắng 2 buổi (6/45 tiết = 13.33%) Cảnh báo vàng
        // - SV thứ 3 & 4: Vắng 3 buổi (9/45 tiết = 20.0%) Cấm thi đỏ
        $redStudent1 = $c1Students[2];
        $redStudent2 = $c1Students[3];

        foreach ([1, 2, 3, 4] as $num) {
            $lesson = $c1Lessons[$num];
            AttendanceSession::updateOrCreate(
                ['lesson_id' => $lesson->id],
                ['qr_token' => Str::random(40), 'expires_at' => $now->copy()->subDays(35 - $num * 7), 'is_active' => false]
            );

            $logs = [];
            foreach ($c1Students as $k => $sid) {
                $status = 'present';
                $method = 'qr';
                $note   = null;

                if ($sid === $sv2->id && in_array($num, [1, 2])) {
                    $status = 'absent_no_permission'; $method = 'manual'; $note = 'Vắng không lý do';
                } elseif (in_array($sid, [$redStudent1, $redStudent2]) && in_array($num, [1, 2, 3])) {
                    $status = 'absent_no_permission'; $method = 'manual'; $note = 'Vắng nhiều buổi liên tiếp';
                } elseif ($k % 9 === 0 && $num === 2) {
                    $status = 'late'; $note = 'Đi trễ 17 phút (tự động ghi nhận)';
                } elseif ($k % 12 === 0 && $num === 3) {
                    $status = 'absent_permission'; $method = 'manual'; $note = 'Xin nghỉ khám bệnh';
                }

                $logs[] = [
                    'lesson_id'  => $lesson->id,
                    'student_id' => $sid,
                    'status'     => $status,
                    'method'     => $method,
                    'device_id'  => $method === 'qr' ? "DEV_{$sid}_L{$num}" : null,
                    'ip_address' => '192.168.1.' . (($sid % 200) + 10),
                    'note'       => $note,
                    'checked_at' => $lesson->lesson_date . ' 07:08:00',
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
            DB::table('attendance_logs')->insertOrIgnore($logs);
        }

        // 8. NHẬT KÝ GIẢNG DẠY & MINH CHỨNG MẪU
        $journalTopics = [
            1 => ['title' => 'Chương 1: Tổng quan Kiến trúc Hệ thống & Chuẩn hóa 3NF', 'status' => 'submitted'],
            2 => ['title' => 'Chương 2: Xây dựng RESTful API & Phân quyền Sanctum RBAC', 'status' => 'submitted'],
            3 => ['title' => 'Chương 3: Cơ chế Dynamic QR Code & Xử lý bất đồng bộ',     'status' => 'submitted'],
            4 => ['title' => 'Chương 4: Kiểm thử API với Postman & Tối ưu truy vấn',   'status' => 'draft'],
        ];

        foreach ($journalTopics as $num => $jt) {
            $journal = TeachingJournal::updateOrCreate(
                ['lesson_id' => $c1Lessons[$num]->id],
                [
                    'lecturer_id'            => $num === 3 ? $gv2->id : $gv1->id,
                    'topic_title'            => $jt['title'],
                    'actual_hours'           => 3,
                    'teaching_content'       => "Triển khai lý thuyết và thực hành trực tiếp tại phòng {$c1Lessons[$num]->room}. Sinh viên thực hiện bài tập theo nhóm.",
                    'student_feedback_notes' => 'Lớp tham gia thảo luận sôi nổi, hoàn thành đúng tiến độ.',
                    'status'                 => $jt['status'],
                ]
            );

            if ($jt['status'] === 'submitted') {
                TeachingEvidence::firstOrCreate(
                    ['journal_id' => $journal->id, 'file_name' => "minh_chung_buoi_{$num}.jpg"],
                    [
                        'file_path' => "journals/sample_evidence_{$num}.jpg",
                        'file_type' => 'image/jpeg',
                        'file_size' => 1048576,
                    ]
                );
            }
        }

        // 9. THÔNG BÁO HỆ THỐNG (ĐA DẠNG LOẠI & TRẠNG THÁI ĐỌC)
        $notificationsData = [
            ['user_id' => $sv2->id,         'type' => 'attendance_warning', 'is_read' => false, 'title' => 'Cảnh báo vàng chuyên cần: Lập trình Web nâng cao', 'content' => 'Bạn đã vắng 6/45 tiết (13.33%). Vui lòng đi học đầy đủ để tránh chạm mốc cấm thi 20%.'],
            ['user_id' => $redStudent1,     'type' => 'attendance_warning', 'is_read' => false, 'title' => 'CẢNH BÁO ĐỎ CẤM THI: Lập trình Web nâng cao',       'content' => 'Tỷ lệ vắng không phép đã đạt 20.0% (9/45 tiết). Bạn có nguy cơ bị cấm thi cuối kỳ.'],
            ['user_id' => $gv1->id,         'type' => 'journal_reminder',   'is_read' => false, 'title' => 'Nhắc nộp sổ đầu bài buổi 4 (LHP_INT101_01)',       'content' => 'Sổ đầu bài buổi 4 hiện đang ở trạng thái bản nháp (draft), vui lòng kiểm tra và nộp chính thức.'],
            ['user_id' => $gv1->id,         'type' => 'system_alert',       'is_read' => true,  'title' => 'Xác nhận lịch dạy bù buổi 3 tại phòng B2-404',     'content' => 'Phòng Đào tạo đã phê duyệt lịch dạy bù lớp LHP_INT101_01 vào ca 4-6 tại phòng B2-404.'],
            ['user_id' => $sv1->id,         'type' => 'system_alert',       'is_read' => false, 'title' => 'Thông báo lịch học hôm nay tại phòng A1-305',      'content' => 'Lớp LHP_INT101_01 diễn ra ca 1-3 hôm nay. Vui lòng chuẩn bị thiết bị để quét mã QR điểm danh.'],
        ];

        foreach ($notificationsData as $n) {
            Notification::firstOrCreate(
                ['user_id' => $n['user_id'], 'title' => $n['title']],
                ['content' => $n['content'], 'type' => $n['type'], 'is_read' => $n['is_read'], 'read_at' => $n['is_read'] ? $now : null]
            );
        }

        $this->command->info('DA NAP DU LIEU MAU DAY DU 12 BANG (4 KHOA - 6 BO MON - 100 GV - 2.000 SV)');
        $this->command->info("Class chinh: {$classes['c1']->class_code} (ID: {$classes['c1']->id}) | Si so: 45 SV");
        $this->command->info("Lesson 5 ID (Hom nay - scheduled): {$c1Lessons[5]->id} | Lesson 6 ID (Cancelled): {$c1Lessons[6]->id}");
    }
}