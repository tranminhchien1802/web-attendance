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
        $this->api($teacher, 'POST', "$lessonPath/qr", ['duration' => 5])->assertNoContent();
        $token = $this->classFor($teacher)['lessons'][0]['qr']['token'];
        $this->assertNotSame($oldToken, $token);
        $checkIn = '/api/portal/attendance/check-in';
        $this->api($student, 'POST', $checkIn, ['token' => $oldToken])->assertUnprocessable();
        $this->assertNull($this->classFor($student)['lessons'][0]['qr']);
        $this->api($student, 'POST', $checkIn, ['token' => $token])->assertOk()->assertJsonPath('duplicate', false);
        $this->api($student, 'POST', $checkIn, ['token' => $token])->assertOk()->assertJsonPath('duplicate', true);

        $this->api($teacher, 'PATCH', "$lessonPath/attendance", ['periods' => 3, 'records' => ['20124002' => 'excused']])->assertNoContent();
        $marks = $this->classFor($teacher)['lessons'][0];
        $this->assertSame('present', $marks['records']['20124001']);
        $this->assertSame('excused', $marks['records']['20124002']);
        $this->assertSame(3, $marks['periods']);
        $this->assertSame(['20124001' => 'present'], $this->classFor($student)['lessons'][0]['records']);

        $this->api($teacher, 'DELETE', "$lessonPath/qr", ['token' => $token])->assertNoContent();
        $this->api($student, 'POST', $checkIn, ['token' => $token])->assertUnprocessable();
        $this->assertDatabaseCount('attendance_logs', 2);

        $journalBody = ['lessonId' => $lesson['id'], 'topic' => 'Buổi thực hành', 'content' => 'Nội dung', 'homework' => 'Bài tập', 'notes' => 'Ghi chú', 'periods' => 3];
        $journal = $this->api($teacher, 'POST', '/api/portal/journals', $journalBody)->assertCreated()->json('id');
        $this->api($teacher, 'POST', '/api/portal/journals', $journalBody)->assertConflict();
        $this->api($teacher, 'PATCH', "/api/portal/journals/$journal", [...$journalBody, 'topic' => 'Đã chỉnh sửa'])->assertOk();
        $this->assertSame('Đã chỉnh sửa', $this->classFor($teacher)['lessons'][0]['journal']['topic']);
        $this->assertSame('Bài tập', $this->classFor($teacher)['lessons'][0]['journal']['homework']);
        $this->assertNull($this->classFor($student)['lessons'][0]['journal']);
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
        $this->api($student, 'POST', '/api/portal/attendance/check-in', ['token' => $token])->assertUnprocessable();

        DB::table('lessons')->where('id', $lesson['id'])->update(['status' => 'cancelled']);
        $this->assertNotContains($lesson['id'], array_column($this->classFor($student)['lessons'], 'id'));
        $this->api($teacher, 'POST', '/api/portal/lessons/'.$lesson['id'].'/qr', ['duration' => 1])->assertNotFound();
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
