<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_protected_api_rejects_missing_token_and_forbids_student_admin_access(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();
        $this->getJson('/api/admin/users')->assertUnauthorized();

        $this->seed();
        Sanctum::actingAs(User::where('role', User::ROLE_STUDENT)->firstOrFail());

        $this->getJson('/api/admin/users')->assertForbidden();
    }
}
