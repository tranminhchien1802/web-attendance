<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminOperationsTest extends TestCase
{
    use RefreshDatabase;

    public function test_announcement_visibility_depends_on_publication_faculty_and_role(): void
    {
        $this->seed();
        $student = User::where('user_code', '20124001')->firstOrFail();
        $teacher = User::where('user_code', 'GV-001')->firstOrFail();
        $otherFaculty = DB::table('faculties')->insertGetId(['faculty_code' => 'QA', 'name' => 'Khoa kiểm thử']);
        $endpoint = '/api/admin/announcements';
        $post = ['title' => 'Thông báo lớp', 'content' => 'Nội dung', 'audience' => 'student', 'facultyId' => $student->faculty_id, 'publish' => true];

        Sanctum::actingAs($student);
        $this->postJson($endpoint, $post)->assertForbidden();
        Sanctum::actingAs(User::where('role', User::ROLE_ADMIN)->firstOrFail());
        $published = $this->postJson($endpoint, $post)->assertCreated()->json('id');
        $this->postJson($endpoint, [...$post, 'title' => 'Khoa khác', 'facultyId' => $otherFaculty])->assertCreated();
        $this->postJson($endpoint, [...$post, 'title' => 'Nháp', 'publish' => false])->assertCreated();

        Sanctum::actingAs($student);
        $this->getJson('/api/portal/announcements')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $published);
        Sanctum::actingAs($teacher);
        $this->getJson('/api/portal/announcements')->assertOk()->assertJsonCount(0, 'data');
        Sanctum::actingAs(User::where('role', User::ROLE_ADMIN)->firstOrFail());
        $this->putJson("$endpoint/$published", [...$post, 'publish' => false])->assertOk();
        Sanctum::actingAs($student);
        $this->getJson('/api/portal/announcements')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_admin_creates_shared_schedule_and_prevents_conflicts(): void
    {
        $this->seed();
        $student = User::where('user_code', '20124001')->firstOrFail();
        $teacher = User::where('user_code', 'GV-001')->firstOrFail();
        $web = DB::table('classes')->where('class_code', 'WEB-01')->value('id');
        $other = DB::table('classes')->where('class_code', 'ATTT-01')->value('id');
        $prefix = '/api/admin/timetable';
        $slot = ['date' => '2030-01-13', 'room' => 'QA-01', 'startTime' => '09:00', 'endTime' => '10:30', 'shiftStart' => 2, 'periods' => 2, 'type' => 'makeup'];

        Sanctum::actingAs($teacher);
        $this->postJson("$prefix/classes/$web/lessons", $slot)->assertForbidden();
        Sanctum::actingAs(User::where('role', User::ROLE_ADMIN)->firstOrFail());
        $this->getJson("$prefix/classes?facultyId=".$student->faculty_id)->assertOk()->assertJsonCount(6, 'data');
        $lesson = $this->postJson("$prefix/classes/$web/lessons", $slot)->assertCreated()->json('id');
        $this->postJson("$prefix/classes/$other/lessons", [...$slot, 'room' => 'QA-02'])->assertConflict();
        $this->putJson("$prefix/lessons/$lesson", [...$slot, 'room' => 'QA-03'])->assertNoContent();

        foreach ([$teacher, $student] as $user) {
            Sanctum::actingAs($user);
            $this->getJson('/api/portal')->assertOk()->assertJsonFragment(['id' => (string) $lesson, 'room' => 'QA-03']);
        }
        Sanctum::actingAs(User::where('role', User::ROLE_ADMIN)->firstOrFail());
        $this->patchJson("$prefix/lessons/$lesson/cancel")->assertNoContent();
        Sanctum::actingAs($student);
        $this->getJson('/api/portal')->assertOk()->assertJsonMissing(['id' => (string) $lesson, 'room' => 'QA-03']);
    }
}
