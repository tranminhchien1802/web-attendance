<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class PortalSyncTest extends TestCase
{
    use RefreshDatabase;

    public function test_teacher_and_student_share_portal_data_without_exposing_other_students(): void
    {
        $this->seed();
        $teacher = $this->login('teacher');
        $otherTeacher = $this->login('teacher2');
        $student = $this->login('student');

        $teacherCourses = collect($this->api($teacher, 'GET', '/api/portal')->assertOk()->json('data'))->keyBy('code');
        $class = $teacherCourses['WEB-01'];
        $this->assertCount(2, $class['roster']);
        $this->assertArrayNotHasKey('AI-01', $teacherCourses->all());
        $lesson = $class['lessons'][0];
        $lessonPath = '/api/portal/lessons/'.$lesson['id'];

        $studentCourses = collect($this->api($student, 'GET', '/api/portal')->assertOk()->json('data'))->keyBy('code');
        $this->assertSame([$studentCourses['WEB-01']['roster'][0]['studentId']], ['20124001']);
        $this->assertCount(1, $studentCourses['WEB-01']['roster']);
        $this->assertArrayNotHasKey('AI-01', $studentCourses->all());
        $this->assertSame($lesson['id'], $studentCourses['WEB-01']['lessons'][0]['id']);

        $this->api($student, 'POST', "$lessonPath/qr", ['duration' => 5])->assertForbidden();
        $this->api($otherTeacher, 'POST', "$lessonPath/qr", ['duration' => 5])->assertNotFound();
        $this->api($otherTeacher, 'PATCH', '/api/portal/classes/WEB-01/grades/20124001', ['kind' => 'exam', 'value' => 8])->assertNotFound();

        $this->api($teacher, 'POST', "$lessonPath/qr", ['duration' => 5])->assertNoContent();
        $oldToken = $this->classFor($teacher)['lessons'][0]['qr']['token'];
        $this->api($teacher, 'POST', "$lessonPath/qr", [
            'duration' => 5, 'reference' => ['latitude' => 10.850000, 'longitude' => 106.770000],
        ])->assertNoContent();
        $token = $this->classFor($teacher)['lessons'][0]['qr']['token'];
        $this->assertNotSame($oldToken, $token);
        $checkIn = '/api/portal/attendance/check-in';
        $position = ['latitude' => 10.850100, 'longitude' => 106.770000, 'accuracy' => 14.5];
        $this->api($student, 'POST', $checkIn, ['token' => $oldToken, 'location' => $position])->assertUnprocessable();
        $this->assertNull($this->classFor($student)['lessons'][0]['qr']);
        $this->api($student, 'POST', $checkIn, ['token' => $token])->assertUnprocessable()->assertJsonValidationErrors('location');
        $this->api($student, 'POST', $checkIn, ['token' => $token, 'location' => [...$position, 'latitude' => 91]])
            ->assertUnprocessable()->assertJsonValidationErrors('location.latitude');
        $this->api($student, 'POST', $checkIn, ['token' => $token, 'location' => $position])->assertOk()->assertJsonPath('duplicate', false);
        $firstLocation = $this->classFor($teacher)['lessons'][0]['attendanceLocations']['20124001'];
        $this->assertEquals($position, array_intersect_key($firstLocation, $position));
        $this->assertSame(11, $firstLocation['distance']);
        $this->assertGreaterThan(0, $firstLocation['recordedAt']);
        $this->api($student, 'POST', $checkIn, ['token' => $token, 'location' => [...$position, 'latitude' => 20]])
            ->assertOk()->assertJsonPath('duplicate', true);
        $this->assertSame($firstLocation, $this->classFor($teacher)['lessons'][0]['attendanceLocations']['20124001']);

        $this->api($teacher, 'PATCH', "$lessonPath/attendance", [
            'periods' => 3, 'records' => ['20124002' => 'excused'], 'notes' => ['20124001' => 'Đã quét QR', '20124002' => 'Có đơn'],
        ])->assertNoContent();
        $marks = $this->classFor($teacher)['lessons'][0];
        $this->assertSame('present', $marks['records']['20124001']);
        $this->assertSame('excused', $marks['records']['20124002']);
        $this->assertSame(3, $marks['periods']);
        $this->assertSame('Có đơn', $marks['attendanceNotes']['20124002']);
        $this->assertDatabaseHas('attendance_logs', ['lesson_id' => $lesson['id'], 'note' => 'Đã quét QR', 'method' => 'qr']);
        $this->api($teacher, 'PATCH', "$lessonPath/attendance", ['periods' => 3, 'records' => [], 'notes' => ['20124001' => '']])->assertNoContent();
        $this->assertArrayNotHasKey('20124001', $this->classFor($teacher)['lessons'][0]['attendanceNotes']);
        $this->assertEmpty($this->classFor($student)['lessons'][0]['attendanceNotes']);
        $this->assertSame(['20124001' => 'present'], $this->classFor($student)['lessons'][0]['records']);
        $this->assertArrayNotHasKey('attendanceLocations', $this->classFor($student)['lessons'][0]);
        $this->assertSame($firstLocation, $this->classFor($teacher)['lessons'][0]['attendanceLocations']['20124001']);

        $this->api($teacher, 'DELETE', "$lessonPath/qr", ['token' => $token])->assertNoContent();
        $this->api($student, 'POST', $checkIn, ['token' => $token, 'location' => $position])->assertUnprocessable();
        $this->assertDatabaseCount('attendance_logs', 2);

        $journalBody = ['lessonId' => $lesson['id'], 'topic' => 'Buổi thực hành', 'content' => 'Nội dung', 'homework' => 'Bài tập', 'notes' => 'Ghi chú', 'periods' => 3];
        $journal = $this->api($teacher, 'POST', '/api/portal/journals', $journalBody)->assertCreated()->json('id');
        $this->api($teacher, 'POST', '/api/portal/journals', $journalBody)->assertConflict();
        $this->api($teacher, 'PATCH', "/api/portal/journals/$journal", [...$journalBody, 'topic' => 'Đã chỉnh sửa'])->assertOk();
        $this->assertSame('Đã chỉnh sửa', $this->classFor($teacher)['lessons'][0]['journal']['topic']);
        $this->assertSame('Bài tập', $this->classFor($teacher)['lessons'][0]['journal']['homework']);
        $this->assertNull($this->classFor($student)['lessons'][0]['journal']);
        $this->assertNull($this->classFor($teacher)['lessons'][0]['journal']['theoryPeriods']);
        $this->api($teacher, 'PATCH', "/api/portal/journals/$journal", [
            ...$journalBody, 'theoryPeriods' => 1, 'practicePeriods' => 1,
        ])->assertUnprocessable();
        $this->api($teacher, 'PATCH', "/api/portal/journals/$journal", [
            ...$journalBody, 'theoryPeriods' => 0, 'practicePeriods' => 3,
        ])->assertOk();
        $this->api($teacher, 'PATCH', "/api/portal/journals/$journal", $journalBody)->assertOk();
        $split = $this->classFor($teacher)['lessons'][0]['journal'];
        $this->assertSame(0, $split['theoryPeriods']);
        $this->assertSame(3, $split['practicePeriods']);
        $this->api($teacher, 'PATCH', "/api/portal/journals/$journal", [...$journalBody, 'periods' => 2])->assertOk();
        $this->assertNull($this->classFor($teacher)['lessons'][0]['journal']['practicePeriods']);
        $this->api($teacher, 'DELETE', "/api/portal/journals/$journal")->assertNoContent();
        $this->assertNull($this->classFor($teacher)['lessons'][0]['journal']);

        $gradePath = '/api/portal/classes/WEB-01/grades/20124001';
        $this->api($teacher, 'PATCH', $gradePath, ['kind' => 'process', 'value' => 0])->assertNoContent();
        $this->api($teacher, 'PATCH', $gradePath, ['kind' => 'exam', 'value' => 8.75])->assertNoContent();
        $this->api($teacher, 'PATCH', '/api/portal/classes/WEB-01/grades/20124002', ['kind' => 'exam', 'value' => 9])->assertNoContent();
        $this->assertSame(['20124001' => ['process' => 0, 'exam' => 8.75]], $this->classFor($student)['grades']);
        $this->api($teacher, 'PATCH', $gradePath, ['kind' => 'process', 'value' => null])->assertNoContent();
        $this->assertSame(['exam' => 8.75], $this->classFor($student)['grades']['20124001']);

        $settings = ['totalPeriods' => 40, 'threshold' => 25, 'includeExcused' => true];
        $this->api($teacher, 'PATCH', '/api/portal/classes/WEB-01/attendance-settings', $settings)->assertNoContent();
        $this->assertSame($settings, $this->classFor($student)['settings']);
    }

    public function test_cancelled_lesson_is_not_exposed_and_expired_qr_is_rejected(): void
    {
        $this->seed();
        $teacher = $this->login('teacher');
        $student = $this->login('student');
        $lesson = $this->classFor($teacher)['lessons'][0];
        $this->api($teacher, 'POST', '/api/portal/lessons/'.$lesson['id'].'/qr', ['duration' => 1])->assertNoContent();
        $token = $this->classFor($teacher)['lessons'][0]['qr']['token'];
        $this->travel(2)->minutes();
        $this->api($student, 'POST', '/api/portal/attendance/check-in', [
            'token' => $token, 'location' => ['latitude' => 0, 'longitude' => 0, 'accuracy' => 12],
        ])->assertUnprocessable();

        DB::table('lessons')->where('id', $lesson['id'])->update(['status' => 'cancelled']);
        $this->assertNotContains($lesson['id'], array_column($this->classFor($student)['lessons'], 'id'));
        $this->api($teacher, 'POST', '/api/portal/lessons/'.$lesson['id'].'/qr', ['duration' => 1])->assertNotFound();
    }

    public function test_journal_import_is_scoped_and_rolls_back_the_entire_batch_on_conflict(): void
    {
        $this->seed();
        $teacher = $this->login('teacher');
        $course = $this->classFor($teacher);
        [$first, $second] = $course['lessons'];
        $import = '/api/portal/classes/WEB-01/journals/import';
        $entry = ['row' => 6, 'lessonId' => $first['id'], 'journalId' => null, 'topic' => 'Thực hành',
            'content' => 'Buổi đầu', 'periods' => 3, 'headcount' => 0, 'confirmed' => true];
        $other = [...$entry, 'row' => 7, 'lessonId' => $second['id'], 'theoryPeriods' => 2, 'practicePeriods' => 1];
        $this->api($teacher, 'POST', $import, ['rows' => [$entry, [...$other, 'periods' => 2]]])->assertUnprocessable();
        $this->assertDatabaseCount('teaching_journals', 0);
        $this->api($teacher, 'POST', $import, ['rows' => [$entry, $other]])->assertNoContent();
        $lessons = $this->classFor($teacher)['lessons'];
        $this->assertSame(0, $lessons[0]['journal']['headcount']);
        $this->assertTrue($lessons[0]['journal']['confirmed']);
        $this->assertSame(2, $lessons[1]['journal']['theoryPeriods']);
        $this->assertSame(1, $lessons[1]['journal']['practicePeriods']);
        $update = [...$entry, 'journalId' => $lessons[0]['journal']['id'], 'topic' => 'Đã sửa'];
        $this->api($teacher, 'POST', $import, ['rows' => [$update, $other]])->assertConflict();
        $this->assertSame('Thực hành', $this->classFor($teacher)['lessons'][0]['journal']['topic']);
        $this->api($teacher, 'POST', $import, ['rows' => [$update, $update]])->assertUnprocessable();
        $this->api($teacher, 'POST', '/api/portal/classes/CSDL-02/journals/import', ['rows' => [$update]])->assertUnprocessable();
        $this->api($this->login('teacher2'), 'POST', $import, ['rows' => [$update]])->assertNotFound();
        $this->api($teacher, 'POST', $import, ['rows' => [$update]])->assertNoContent();
        $this->assertSame('Đã sửa', $this->classFor($teacher)['lessons'][0]['journal']['topic']);
    }

    private function login(string $name): string
    {
        return $this->postJson('/api/login', ['account' => $name.'@hcmute.edu.vn', 'password' => '123456'])
            ->assertOk()->json('access_token');
    }

    private function classFor(string $token): array
    {
        return collect($this->api($token, 'GET', '/api/portal')->assertOk()->json('data'))->firstWhere('code', 'WEB-01');
    }

    private function api(string $token, string $method, string $uri, array $body = []): TestResponse
    {
        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');

        return $this->json($method, $uri, $body, ['Authorization' => 'Bearer '.$token]);
    }
}
