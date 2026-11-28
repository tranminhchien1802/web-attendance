<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Department;
use Illuminate\Http\Request;

class DepartmentController extends Controller
{
    /**
     * GET /api/admin/departments
     * Danh sách Bộ môn (hỗ trợ lọc theo faculty_id và từ khóa)
     */
    public function index(Request $request)
    {
        $query = Department::with('faculty:id,faculty_code,name')
            ->withCount(['lecturers', 'subjects']);

        if ($request->filled('faculty_id')) {
            $query->where('faculty_id', $request->faculty_id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('department_code', 'like', "%{$search}%")
                  ->orWhere('name', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'data' => $query->orderBy('faculty_id')->orderBy('name')->get(),
        ]);
    }

    /**
     * POST /api/admin/departments
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'faculty_id'      => 'required|exists:faculties,id',
            'department_code' => 'required|string|max:20|unique:departments,department_code',
            'name'            => 'required|string|max:150',
            'description'     => 'nullable|string|max:255',
            'is_active'       => 'nullable|boolean',
        ], [
            'faculty_id.required'      => 'Vui lòng chọn Khoa trực thuộc.',
            'faculty_id.exists'        => 'Khoa được chọn không tồn tại.',
            'department_code.required' => 'Vui lòng nhập mã Bộ môn.',
            'department_code.unique'   => 'Mã Bộ môn đã tồn tại.',
            'name.required'            => 'Vui lòng nhập tên Bộ môn.',
        ]);

        $department = Department::create([
            'faculty_id'      => $validated['faculty_id'],
            'department_code' => strtoupper(trim($validated['department_code'])),
            'name'            => trim($validated['name']),
            'description'     => $validated['description'] ?? null,
            'is_active'       => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'Tạo Bộ môn thành công.',
            'data'    => $department->load('faculty:id,faculty_code,name'),
        ], 201);
    }

    /**
     * PUT /api/admin/departments/{id}
     */
    public function update(Request $request, $id)
    {
        $department = Department::findOrFail($id);

        $validated = $request->validate([
            'faculty_id'      => 'sometimes|required|exists:faculties,id',
            'department_code' => "sometimes|required|string|max:20|unique:departments,department_code,{$department->id}",
            'name'            => 'sometimes|required|string|max:150',
            'description'     => 'nullable|string|max:255',
            'is_active'       => 'sometimes|boolean',
        ]);

        if (isset($validated['department_code'])) {
            $validated['department_code'] = strtoupper(trim($validated['department_code']));
        }

        $department->update($validated);

        return response()->json([
            'message' => 'Cập nhật Bộ môn thành công.',
            'data'    => $department->load('faculty:id,faculty_code,name'),
        ]);
    }

    /**
     * DELETE /api/admin/departments/{id}
     * Chặn xóa cứng nếu đã có Giảng viên hoặc Môn học trực thuộc
     */
    public function destroy($id)
    {
        $department = Department::withCount(['lecturers', 'subjects'])->findOrFail($id);

        if ($department->lecturers_count > 0 || $department->subjects_count > 0) {
            return response()->json([
                'message' => 'Bộ môn đang có Giảng viên hoặc Môn học trực thuộc, không thể xóa cứng. Vui lòng chuyển sang trạng thái ngừng hoạt động (is_active = false).'
            ], 400);
        }

        $department->delete();

        return response()->json([
            'message' => 'Đã xóa Bộ môn.'
        ]);
    }
}