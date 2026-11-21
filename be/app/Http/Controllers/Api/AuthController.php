<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Xử lý Đăng nhập (UC-01)
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'account'  => 'required|string',
            'password' => 'required|string',
        ], [
            'account.required'  => 'Vui lòng nhập Email hoặc Mã số định danh.',
            'password.required' => 'Vui lòng nhập mật khẩu.',
        ]);

        // Đăng nhập linh hoạt bằng Email HOẶC user_code
        $user = User::where('email', $request->account)
                    ->orWhere('user_code', $request->account)
                    ->first();

        // 1. Kiểm tra tài khoản & mật khẩu Hash (HTTP 401)
        if (!$user || !Hash::check($request->password, $user->password)) {
            return $this->invalidCredentials();
        }

        return DB::transaction(function () use ($request, $user) {
            // Giữ khóa đến khi tạo token để mật khẩu vừa bị cấp lại không sinh được phiên mới.
            $account = User::query()->lockForUpdate()->find($user->getKey());
            if (!$account || $account->password !== $user->password) {
                return $this->invalidCredentials();
            }

            if (!$account->is_active) {
                return response()->json([
                    'status'  => 'error',
                    'message' => 'Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ Admin.'
                ], 403);
            }

            $account->load('faculty:id,faculty_code,name');
            $token = $account->createToken('auth_token')->plainTextToken;

            return response()->json([
                'status'       => 'success',
                'message'      => 'Đăng nhập thành công.',
                'access_token' => $token,
                'token_type'   => 'Bearer',
                'user'         => (new UserResource($account))->resolve($request),
            ], 200);
        });
    }

    private function invalidCredentials(): JsonResponse
    {
        return response()->json([
            'status'  => 'error',
            'message' => 'Email/Mã số hoặc mật khẩu không chính xác.'
        ], 401);
    }

    /**
     * Lấy thông tin User đang đăng nhập (Check Token)
     */
    public function me(Request $request)
    {
        $user = $request->user()->load('faculty:id,faculty_code,name');

        return response()->json([
            'status' => 'success',
            'user'   => (new UserResource($user))->resolve($request),
        ], 200);
    }

    /**
     * Xử lý Đăng xuất (Thu hồi Sanctum Token)
     */
    public function logout(Request $request)
    {
        // Xóa Token hiện tại của User
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Đăng xuất thành công.'
        ], 200);
    }

    /**
     * Đổi mật khẩu cá nhân (FR-01)
     */
    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => 'required|string',
            'new_password'     => 'required|string|min:8|confirmed|different:current_password',
        ], [
            'current_password.required' => 'Vui lòng nhập mật khẩu hiện tại.',
            'new_password.required'     => 'Vui lòng nhập mật khẩu mới.',
            'new_password.min'          => 'Mật khẩu mới phải có ít nhất 8 ký tự.',
            'new_password.confirmed'    => 'Xác nhận mật khẩu mới không khớp.',
            'new_password.different'    => 'Mật khẩu mới phải khác mật khẩu hiện tại.',
        ]);

        $user = $request->user();

        if (!Hash::check($request->current_password, $user->password)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Mật khẩu hiện tại không chính xác.'
            ], 422);
        }

        // Model User đã khai báo cast 'password' => 'hashed' nên Laravel tự mã hóa Bcrypt
        $user->update([
            'password' => $request->new_password,
        ]);

        return response()->json([
            'status'  => 'success',
            'message' => 'Đổi mật khẩu thành công.'
        ], 200);
    }
}
