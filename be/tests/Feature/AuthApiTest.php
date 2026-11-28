<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_endpoint_returns_ok(): void
    {
        $this->get('/up')->assertOk();
    }

    public function test_student_can_login_and_load_profile_with_legacy_faculty(): void
    {
        $this->seed();
        $student = User::where('user_code', '20124001')->firstOrFail();
        $student->update(['faculty_id' => null, 'faculty' => 'Khoa cũ']);

        $token = $this->postJson('/api/login', ['account' => '20124001', 'password' => '123456'])
            ->assertOk()
            ->assertJsonPath('user.role', 'student')
            ->assertJsonPath('user.faculty', 'Khoa cũ')
            ->assertJsonStructure(['access_token'])
            ->json('access_token');
        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('user.userCode', '20124001');
        $this->postJson('/api/logout')->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_login_rejects_bad_credentials_and_disabled_accounts(): void
    {
        $this->seed();
        $credentials = ['account' => 'teacher@hcmute.edu.vn', 'password' => '123456'];
        $this->postJson('/api/login', [...$credentials, 'password' => 'wrong'])->assertUnauthorized();

        User::where('email', $credentials['account'])->firstOrFail()->update(['is_active' => false]);
        $this->postJson('/api/login', $credentials)->assertForbidden();
    }

    public function test_admin_can_manage_accounts_without_deleting_academic_records(): void
    {
        $this->seed();
        Sanctum::actingAs(User::where('role', User::ROLE_ADMIN)->firstOrFail());

        $this->getJson('/api/admin/users')->assertOk()->assertJsonCount(5, 'data');
        $body = ['user_code' => 'QA001', 'name' => 'Integration QA', 'email' => 'qa@example.test',
            'password' => 'Qa123456!', 'gender' => 'male', 'role' => 'lecturer', 'is_active' => true];
        $id = $this->postJson('/api/admin/users', $body)->assertCreated()->assertJsonPath('data.role', 'teacher')->json('data.id');
        $this->putJson('/api/admin/users/'.$id, [...$body, 'name' => 'Updated QA'])
            ->assertOk()->assertJsonPath('data.fullName', 'Updated QA');
        $this->deleteJson('/api/admin/users/'.$id)->assertNoContent();

        $enrolled = User::where('user_code', '20124001')->firstOrFail();
        $this->deleteJson('/api/admin/users/'.$enrolled->id)->assertConflict();
        $this->assertDatabaseHas('users', ['id' => $enrolled->id]);
    }

    public function test_students_cannot_list_accounts(): void
    {
        $this->seed();
        Sanctum::actingAs(User::where('role', User::ROLE_STUDENT)->firstOrFail());
        $this->getJson('/api/users')->assertForbidden();
        $this->getJson('/api/admin/users')->assertForbidden();
    }

    public function test_admin_can_reset_student_and_lecturer_passwords(): void
    {
        $this->seed();
        $admin = User::where('role', User::ROLE_ADMIN)->firstOrFail();
        $adminToken = $admin->createToken('test')->plainTextToken;

        foreach ([User::ROLE_STUDENT, User::ROLE_LECTURER] as $role) {
            $user = User::where('role', $role)->firstOrFail();
            $user->setRememberToken('old-remember-token');
            $user->save();
            $oldToken = $user->createToken('test')->plainTextToken;
            $url = '/api/admin/users/'.$user->id;

            $this->app['auth']->forgetGuards();
            $response = $this->withToken($adminToken)->postJson($url.'/reset-password')->assertOk();
            $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
            $password = $response->json('password');
            $this->assertSame(20, strlen($password));
            $user->refresh();
            $this->assertTrue(Hash::check($password, $user->password));
            $this->assertNull($user->getRawOriginal('remember_token'));
            $this->assertSame(0, $user->tokens()->count());
            $this->getJson($url)->assertOk()->assertJsonMissingPath('data.password');

            $this->app['auth']->forgetGuards();
            $this->withToken($oldToken)->getJson('/api/me')->assertUnauthorized();
            $this->postJson('/api/login', ['account' => $user->email, 'password' => '123456'])->assertUnauthorized();
            $this->postJson('/api/login', ['account' => $user->email, 'password' => $password])->assertOk();
        }
    }

    public function test_password_reset_rejects_non_admin_callers_and_admin_targets(): void
    {
        $this->seed();
        $admin = User::where('role', User::ROLE_ADMIN)->firstOrFail();
        $student = User::where('role', User::ROLE_STUDENT)->firstOrFail();
        $teacher = User::where('role', User::ROLE_LECTURER)->firstOrFail();
        $url = '/api/admin/users/'.$student->id.'/reset-password';

        $this->postJson($url)->assertUnauthorized();
        Sanctum::actingAs($student);
        $this->postJson($url)->assertForbidden();
        Sanctum::actingAs($teacher);
        $this->postJson($url)->assertForbidden();
        Sanctum::actingAs($admin);
        $this->postJson('/api/admin/users/'.$admin->id.'/reset-password')->assertForbidden();
        $this->assertTrue(Hash::check('123456', $student->fresh()->password));
    }
}
