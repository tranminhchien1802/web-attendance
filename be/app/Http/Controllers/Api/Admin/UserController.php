<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    // GET /api/admin/users?role=lecturer&faculty_id=1&search=
    public function index(Request $request)
    {
        $query = User::with('faculty:id,faculty_code,name');

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('faculty_id')) {
            $query->where('faculty_id', $request->faculty_id);
        }

        if ($request->has('is_active') && $request->is_active !== '') {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('user_code', 'like', "%{$search}%")
                  ->orWhere('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'data' => UserResource::collection($query->latest()->get())->resolve($request)
        ]);
    }

    // POST /api/admin/users
    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_code'  => 'required|string|max:20|unique:users,user_code',
            'name'       => 'required|string|max:100',
            'email'      => 'required|email|max:100|unique:users,email',
            'password'   => 'required|string|min:6',
            'phone'      => 'nullable|string|max:15',
            'gender'     => 'required|in:male,female',
            'role'       => 'required|in:admin,lecturer,student',
            'faculty_id' => 'nullable|exists:faculties,id',
            'faculty'    => 'nullable|string|max:100',
            'department' => 'nullable|string|max:100',
            'major'      => 'nullable|string|max:100',
            'avatar'     => 'nullable|string|max:255',
            'is_active'  => 'boolean',
        ], [
            'user_code.unique' => 'Mã số (SV/GV/Admin) đã tồn tại.',
            'email.unique'     => 'Email đã được sử dụng.',
            'faculty_id.exists'=> 'Khoa được chọn không hợp lệ.',
        ]);

        if ($validated['role'] === 'admin') {
            $validated['faculty_id'] = null;
        } elseif (!array_key_exists('faculty_id', $validated) && !empty($validated['faculty'])) {
            $validated['faculty_id'] = DB::table('faculties')->where('name', $validated['faculty'])->value('id');
        }

        $user = User::create($validated)->load('faculty:id,faculty_code,name');

        return response()->json([
            'message' => 'Tạo tài khoản thành công.',
            'data'    => (new UserResource($user))->resolve($request)
        ], 201);
    }

    // GET /api/admin/users/{id}
    public function show(Request $request, $id)
    {
        $user = User::with('faculty:id,faculty_code,name')->findOrFail($id);

        return response()->json([
            'data' => (new UserResource($user))->resolve($request)
        ]);
    }

    // PUT /api/admin/users/{id}
    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'user_code'  => 'required|string|max:20|unique:users,user_code,' . $user->id,
            'name'       => 'required|string|max:100',
            'email'      => 'required|email|max:100|unique:users,email,' . $user->id,
            'password'   => 'nullable|string|min:6',
            'phone'      => 'nullable|string|max:15',
            'gender'     => 'required|in:male,female',
            'role'       => 'required|in:admin,lecturer,student',
            'faculty_id' => 'nullable|exists:faculties,id',
            'faculty'    => 'nullable|string|max:100',
            'department' => 'nullable|string|max:100',
            'major'      => 'nullable|string|max:100',
            'avatar'     => 'nullable|string|max:255',
            'is_active'  => 'boolean',
        ], [
            'user_code.unique' => 'Mã số (SV/GV/Admin) đã tồn tại.',
            'email.unique'     => 'Email đã được sử dụng.',
        ]);

        if (empty($validated['password'])) {
            unset($validated['password']);
        }

        if ($validated['role'] === 'admin') {
            $validated['faculty_id'] = null;
        }

        abort_if($request->user()->is($user) && ($validated['role'] !== User::ROLE_ADMIN || ($validated['is_active'] ?? true) === false), 422, 'Không thể tự khóa hoặc đổi vai trò tài khoản đang đăng nhập.');
        if ($validated['role'] !== $user->role) {
            $this->checkAcademicRecords($user);
        }
        if (array_key_exists('faculty', $validated) && !array_key_exists('faculty_id', $validated)) {
            $validated['faculty_id'] = DB::table('faculties')->where('name', $validated['faculty'])->value('id');
        }
        DB::transaction(function () use ($user, $validated) {
            $user->update($validated);
            if (!$user->is_active || $user->wasChanged(['role', 'password'])) {
                $user->tokens()->delete();
            }
        });
        $user->load('faculty:id,faculty_code,name');

        return response()->json([
            'message' => 'Cập nhật thông tin thành công.',
            'data'    => (new UserResource($user))->resolve($request)
        ]);
    }

    public function resetPassword(User $user): JsonResponse
    {
        $password = DB::transaction(function () use ($user) {
            $account = User::query()->lockForUpdate()->findOrFail($user->getKey());
            abort_unless(in_array($account->role, [User::ROLE_STUDENT, User::ROLE_LECTURER], true), 403, 'Chỉ có thể cấp lại mật khẩu cho sinh viên và giảng viên.');

            $password = Str::password(20, symbols: false);
            $account->password = $password;
            $account->setRememberToken(null);
            $account->save();
            $account->tokens()->delete();

            return $password;
        });

        return response()->json(['password' => $password], 200, ['Cache-Control' => 'no-store']);
    }

    // PATCH /api/admin/users/{id}/toggle-status
    public function toggleStatus(Request $request, $id)
    {
        $user = User::findOrFail($id);

        if ($request->user()->id === $user->id) {
            return response()->json([
                'message' => 'Không thể tự khóa tài khoản đang đăng nhập.'
            ], 400);
        }

        $user->is_active = !$user->is_active;
        $user->save();

        // Thu hồi toàn bộ token đang đăng nhập nếu khóa tài khoản
        if (!$user->is_active) {
            $user->tokens()->delete();
        }

        $user->load('faculty:id,faculty_code,name');

        return response()->json([
            'message' => $user->is_active ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.',
            'data'    => (new UserResource($user))->resolve($request)
        ]);
    }

    public function destroy(User $user)
    {
        abort_if($user->role === User::ROLE_ADMIN, 403, 'Không thể xóa tài khoản quản trị.');
        DB::transaction(function () use ($user) {
            $this->checkAcademicRecords($user);
            $user->tokens()->delete();
            $user->delete();
        });

        return response()->noContent();
    }

    public function updateRole(Request $request, User $user)
    {
        abort_if($user->role === User::ROLE_ADMIN, 403, 'Không thể đổi vai trò tài khoản quản trị.');
        $data = $request->validate(['role' => ['required', Rule::in(['teacher', 'lecturer', 'student'])]]);
        $role = $data['role'] === 'teacher' ? User::ROLE_LECTURER : $data['role'];
        if ($user->role !== $role) {
            $this->checkAcademicRecords($user);
            DB::transaction(function () use ($user, $role) {
                $user->update(['role' => $role]);
                $user->tokens()->delete();
            });
        }

        return response()->json(['data' => (new UserResource($user->load('faculty')))->resolve($request)]);
    }

    private function checkAcademicRecords(User $user): void
    {
        $id = $user->id;
        $hasRecords = DB::table('class_students')->where('student_id', $id)->exists()
            || DB::table('classes')->where('lecturer_id', $id)->exists()
            || DB::table('lessons')->where('actual_lecturer_id', $id)->exists()
            || DB::table('teaching_journals')->where('lecturer_id', $id)->exists()
            || DB::table('attendance_logs')->where('student_id', $id)->exists();
        abort_if($hasRecords, 409, 'Tài khoản đang gắn với dữ liệu học phần. Hãy dùng chức năng khóa tài khoản.');
    }
}
