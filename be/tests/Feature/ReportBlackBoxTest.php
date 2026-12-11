<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ReportBlackBoxTest extends TestCase
{
    use RefreshDatabase;

    private const POSITION = ['latitude' => 10.85, 'longitude' => 106.77, 'accuracy' => 15];

    public static function qrDurationCases(): array
    {
        return [
            'BB-A05' => [1, 204],
            'BB-A06' => [0, 422],
            'BB-A07' => [30, 204],
            'BB-A08' => [31, 422],
        ];
    }

    #[DataProvider('qrDurationCases')]
    public function test_qr_duration_boundary(int $duration, int $status): void
    {
        $this->seed();
        $lesson = $this->useTeacherAndLesson();
        $this->postJson("/api/portal/lessons/{$lesson}/qr", ['duration' => $duration])->assertStatus($status);

        if ($status === 204) {
            $session = DB::table('attendance_sessions')->where('lesson_id', $lesson)->first();
            $this->assertTrue((bool) $session->is_active);
            $this->assertDateInterval($duration, $session->created_at, $session->expires_at);
        } else {
            $this->assertDatabaseMissing('attendance_sessions', ['lesson_id' => $lesson]);
        }
    }

    public static function locationCases(): array
    {
        return [
            'BB-A09' => [['latitude' => 90, 'longitude' => -180, 'accuracy' => 0], null],
            'BB-A10' => [['latitude' => 90.0001], 'location.latitude'],
            'BB-A11' => [['longitude' => -180.0001], 'location.longitude'],
            'BB-A12' => [['accuracy' => -1], 'location.accuracy'],
        ];
    }

    #[DataProvider('locationCases')]
    public function test_qr_position_domain(array $position, ?string $field): void
    {
        $this->seed();
        $lesson = $this->useTeacherAndLesson();
        $this->postJson("/api/portal/lessons/{$lesson}/qr", ['duration' => 5])->assertNoContent();
        $token = DB::table('attendance_sessions')->where('lesson_id', $lesson)->value('qr_token');
        $student = User::where('user_code', '20124001')->firstOrFail();
        Sanctum::actingAs($student);

        $response = $this->postJson('/api/portal/attendance/check-in', [
            'token' => $token,
            'location' => [...self::POSITION, ...$position],
        ]);
        $entry = ['lesson_id' => $lesson, 'student_id' => $student->id];
        if ($field === null) {
            $response->assertOk()->assertJsonPath('duplicate', false);
            $this->assertDatabaseHas('attendance_logs', $entry + ['status' => 'present']);
        } else {
            $response->assertUnprocessable()->assertJsonValidationErrors($field);
            $this->assertDatabaseMissing('attendance_logs', $entry);
        }
    }

    public function test_bb_b07_login_needs_an_account(): void
    {
        $this->postJson('/api/login', ['password' => 'fixture-password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('account')
            ->assertJsonMissingPath('access_token');
    }

    public static function noteCases(): array
    {
        return ['BB-C03' => [255, 204], 'BB-C04' => [256, 422]];
    }

    #[DataProvider('noteCases')]
    public function test_attendance_note_boundary(int $length, int $status): void
    {
        $this->seed();
        $lesson = $this->useTeacherAndLesson();
        $student = User::where('user_code', '20124001')->firstOrFail();
        $note = str_repeat('a', $length);
        $this->patchJson("/api/portal/lessons/{$lesson}/attendance", [
            'periods' => 2,
            'records' => [$student->user_code => 'present'],
            'notes' => [$student->user_code => $note],
        ])->assertStatus($status);

        $entry = ['lesson_id' => $lesson, 'student_id' => $student->id];
        if ($status === 204) {
            $this->assertDatabaseHas('attendance_logs', $entry + ['note' => $note]);
        } else {
            $this->assertDatabaseMissing('attendance_logs', $entry);
        }
    }

    public static function journalCases(): array
    {
        return [
            'BB-C08' => [['topic' => 'Khai giảng', 'periods' => 2, 'headcount' => 20], 201],
            'BB-C09' => [['content' => ''], 422],
            'BB-C10' => [['topic' => str_repeat('a', 255)], 201],
            'BB-C11' => [['topic' => str_repeat('a', 256)], 422],
            'BB-C12' => [['theoryPeriods' => 1, 'practicePeriods' => 2], 201],
            'BB-C13' => [['theoryPeriods' => 1, 'practicePeriods' => 1], 422],
        ];
    }

    #[DataProvider('journalCases')]
    public function test_journal_validation(array $changes, int $status): void
    {
        $this->seed();
        $lesson = $this->useTeacherAndLesson();
        $body = [
            'lessonId' => $lesson, 'topic' => 'Fixture',
            'content' => 'Nội dung giảng dạy', 'periods' => 3,
        ];
        $body = [...$body, ...$changes];
        $this->postJson('/api/portal/journals', $body)->assertStatus($status);

        if ($status === 201) {
            $this->assertDatabaseHas('teaching_journals', [
                'lesson_id' => $lesson, 'topic_title' => $body['topic'], 'actual_hours' => $body['periods'],
            ]);
            $journal = DB::table('teaching_journals')->where('lesson_id', $lesson)->first();
            if (isset($body['headcount'])) {
                $this->assertSame($body['headcount'], (int) $journal->headcount);
            }
            if (isset($body['theoryPeriods'], $body['practicePeriods'])) {
                $this->assertSame($body['theoryPeriods'], (int) $journal->theory_periods);
                $this->assertSame($body['practicePeriods'], (int) $journal->practice_periods);
            }
        } else {
            $this->assertDatabaseMissing('teaching_journals', ['lesson_id' => $lesson]);
        }
    }

    public static function announcementCases(): array
    {
        return ['BB-D15' => [200, 201], 'BB-D16' => [201, 422]];
    }

    #[DataProvider('announcementCases')]
    public function test_announcement_title_boundary(int $length, int $status): void
    {
        $this->seed();
        Sanctum::actingAs(User::where('role', User::ROLE_ADMIN)->firstOrFail());
        $title = str_repeat('a', $length);
        $response = $this->postJson('/api/admin/announcements', [
            'title' => $title, 'content' => 'Nội dung thử', 'audience' => 'student',
            'facultyId' => null, 'publish' => false,
        ])->assertStatus($status);
        if ($status === 201) {
            $this->assertDatabaseHas('announcements', ['id' => $response->json('id'), 'title' => $title]);
        } else {
            $response->assertJsonValidationErrors('title');
        }
    }

    private function useTeacherAndLesson(): int
    {
        Sanctum::actingAs(User::where('user_code', 'GV-001')->firstOrFail());

        return (int) DB::table('lessons')->where('class_id', DB::table('classes')->where('class_code', 'WEB-01')->value('id'))
            ->orderBy('id')->value('id');
    }

    private function assertDateInterval(int $minutes, string $from, string $to): void
    {
        $this->assertSame($minutes * 60, strtotime($to) - strtotime($from));
    }
}
