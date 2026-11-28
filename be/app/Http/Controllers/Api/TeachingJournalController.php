<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\TeachingEvidence;
use App\Models\TeachingJournal;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class TeachingJournalController extends Controller
{
    /**
     * GET /api/journals
     * Tra cứu & Lọc Nhật ký giảng dạy Admin và Lecturer
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $query = TeachingJournal::with([
            'lesson.courseClass.subject',
            'lecturer:id,user_code,name,email',
            'evidences',
        ]);

        // Giảng viên chỉ xem được nhật ký của lớp mình phụ trách hoặc dạy thay
        if ($user->role === 'lecturer') {
            $query->where(function ($q) use ($user) {
                $q->where('lecturer_id', $user->id)
                  ->orWhereHas('lesson', fn ($l) => $l->where('actual_lecturer_id', $user->id))
                  ->orWhereHas('lesson.courseClass', fn ($c) => $c->where('lecturer_id', $user->id));
            });
        } elseif ($request->filled('lecturer_id')) {
            $query->where('lecturer_id', $request->lecturer_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('semester')) {
            $query->whereHas('lesson.courseClass', fn ($q) => $q->where('semester', $request->semester));
        }

        if ($request->filled('subject_id')) {
            $query->whereHas('lesson.courseClass', fn ($q) => $q->where('subject_id', $request->subject_id));
        }

        if ($request->filled('class_id')) {
            $query->whereHas('lesson', fn ($q) => $q->where('class_id', $request->class_id));
        }

        if ($request->filled('date_from')) {
            $query->whereHas('lesson', fn ($q) => $q->whereDate('lesson_date', '>=', $request->date_from));
        }

        if ($request->filled('date_to')) {
            $query->whereHas('lesson', fn ($q) => $q->whereDate('lesson_date', '<=', $request->date_to));
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('topic_title', 'like', "%{$search}%")
                  ->orWhere('teaching_content', 'like', "%{$search}%");
            });
        }

        $perPage = min((int) $request->input('per_page', 15), 100);

        return response()->json($query->latest('id')->paginate($perPage));
    }

    /**
     * GET /api/lecturer/lessons/{lessonId}/journal
     * Xem chi tiết sổ đầu bài của 1 buổi học
     */
    public function showByLesson(Request $request, $lessonId)
    {
        $lesson = Lesson::with(['courseClass.subject', 'journal.evidences', 'journal.lecturer:id,user_code,name'])
            ->findOrFail($lessonId);

        if (!$this->canAccessLesson($request->user(), $lesson)) {
            return response()->json(['message' => 'Bạn không có quyền truy cập buổi học này.'], 403);
        }

        return response()->json([
            'lesson'  => $lesson,
            'journal' => $lesson->journal,
        ]);
    }

    /**
     * POST /api/lecturer/lessons/{lessonId}/journal
     * Ghi / Cập nhật Sổ đầu bài (draft / submitted) & Upload Minh chứng 
     */
    public function storeOrUpdate(Request $request, $lessonId)
    {
        $user = $request->user();
        $lesson = Lesson::with('courseClass')->findOrFail($lessonId);

        if (!$this->canAccessLesson($user, $lesson)) {
            return response()->json(['message' => 'Bạn không phụ trách buổi học này.'], 403);
        }

        if ($lesson->status === 'cancelled') {
            return response()->json(['message' => 'Buổi học đã bị hủy, không thể ghi nhật ký.'], 400);
        }

        $existingJournal = TeachingJournal::where('lesson_id', $lesson->id)->first();
        if ($existingJournal && $existingJournal->status === 'submitted') {
            return response()->json([
                'message' => 'Nhật ký giảng dạy này đã nộp chính thức và bị khóa chỉnh sửa.'
            ], 403);
        }

        $validated = $request->validate([
            'topic_title'            => 'required|string|max:255',
            'actual_hours'           => 'required|integer|min:1|max:10',
            'teaching_content'       => 'required|string',
            'student_feedback_notes' => 'nullable|string',
            'status'                 => 'required|in:draft,submitted',
            'files'                  => 'nullable|array',
            'files.*'                => 'file|mimes:png,jpg,jpeg,pdf|max:5120', // BR-04: <= 5MB
        ], [
            'topic_title.required'      => 'Vui lòng nhập tên bài giảng.',
            'actual_hours.required'     => 'Vui lòng nhập số tiết thực tế.',
            'teaching_content.required' => 'Vui lòng nhập nội dung giảng dạy.',
            'status.in'                 => 'Trạng thái chỉ chấp nhận draft hoặc submitted.',
            'files.*.mimes'             => 'Tệp minh chứng chỉ hỗ trợ định dạng .png, .jpg, .jpeg, .pdf.',
            'files.*.max'               => 'Dung lượng mỗi tệp minh chứng không được vượt quá 5MB.',
        ]);

        $journal = DB::transaction(function () use ($validated, $lesson, $user, $request) {
            $journal = TeachingJournal::updateOrCreate(
                ['lesson_id' => $lesson->id],
                [
                    'lecturer_id'            => $user->id,
                    'topic_title'            => $validated['topic_title'],
                    'actual_hours'           => $validated['actual_hours'],
                    'teaching_content'       => $validated['teaching_content'],
                    'student_feedback_notes' => $validated['student_feedback_notes'] ?? null,
                    'status'                 => $validated['status'],
                ]
            );

            if ($request->hasFile('files')) {
                foreach ($request->file('files') as $file) {
                    $path = $file->store("journals/lesson_{$lesson->id}", 'public');

                    TeachingEvidence::create([
                        'journal_id' => $journal->id,
                        'file_name'  => $file->getClientOriginalName(),
                        'file_path'  => $path,
                        'file_type'  => $file->getClientMimeType(),
                        'file_size'  => $file->getSize(),
                    ]);
                }
            }

            if ($validated['status'] === 'submitted' && $lesson->status !== 'completed') {
                $lesson->update(['status' => 'completed']);
            }

            return $journal;
        });

        return response()->json([
            'message' => $validated['status'] === 'submitted'
                ? 'Nộp sổ nhật ký giảng dạy thành công.'
                : 'Đã lưu bản nháp nhật ký giảng dạy.',
            'data'    => $journal->load(['evidences', 'lecturer:id,user_code,name']),
        ]);
    }

    /**
     * DELETE /api/lecturer/evidences/{evidenceId}
     * Xóa tệp minh chứng khi sổ đầu bài vẫn đang ở trạng thái draft
     */
    public function deleteEvidence(Request $request, $evidenceId)
    {
        $evidence = TeachingEvidence::with('journal.lesson.courseClass')->findOrFail($evidenceId);
        $journal = $evidence->journal;

        if (!$this->canAccessLesson($request->user(), $journal->lesson)) {
            return response()->json(['message' => 'Không có quyền thao tác.'], 403);
        }

        if ($journal->status === 'submitted') {
            return response()->json(['message' => 'Nhật ký đã nộp chính thức, không thể xóa minh chứng.'], 403);
        }

        Storage::disk('public')->delete($evidence->file_path);
        $evidence->delete();

        return response()->json(['message' => 'Đã xóa tệp minh chứng.']);
    }

    private function canAccessLesson($user, Lesson $lesson): bool
    {
        if ($user->role === 'admin') {
            return true;
        }

        return $lesson->courseClass->lecturer_id === $user->id
            || $lesson->actual_lecturer_id === $user->id;
    }
}