<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AnnouncementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return $this->listing($request, admin: true);
    }

    public function feed(Request $request): JsonResponse
    {
        return $this->listing($request, admin: false);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->fields($request);
        $id = DB::table('announcements')->insertGetId([
            ...$data,
            'author_id' => $request->user()->id,
            'published_at' => $request->boolean('publish') ? now() : null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['id' => $id], 201);
    }

    public function update(Request $request, int $announcement): JsonResponse
    {
        $data = $this->fields($request);
        DB::transaction(function () use ($request, $announcement, $data) {
            $post = DB::table('announcements')->where('id', $announcement)->lockForUpdate()->first();
            abort_if(!$post, 404, 'Không tìm thấy thông báo.');
            DB::table('announcements')->where('id', $announcement)->update([
                ...$data,
                'published_at' => $request->boolean('publish') ? ($post->published_at ?? now()) : null,
                'updated_at' => now(),
            ]);
        });

        return response()->json(['id' => $announcement]);
    }

    private function fields(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'content' => ['required', 'string', 'max:10000'],
            'audience' => ['required', Rule::in(['all', 'student', 'lecturer'])],
            'facultyId' => ['present', 'nullable', 'integer', 'exists:faculties,id'],
            'publish' => ['required', 'boolean'],
        ]);

        return [
            'title' => $data['title'],
            'content' => $data['content'],
            'audience' => $data['audience'],
            'faculty_id' => $data['facultyId'],
        ];
    }

    private function listing(Request $request, bool $admin): JsonResponse
    {
        $options = $request->validate(['perPage' => ['sometimes', 'integer', 'between:1,30']]);
        $query = DB::table('announcements as posts')
            ->leftJoin('faculties', 'faculties.id', '=', 'posts.faculty_id')
            ->select('posts.*', 'faculties.name as faculty');
        if ($admin) {
            $query->orderByDesc('posts.updated_at');
        } else {
            $user = $request->user();
            $query->whereNotNull('posts.published_at')->where('posts.published_at', '<=', now())
                ->whereIn('posts.audience', ['all', $user->role])
                ->where(function ($scope) use ($user) {
                    $scope->whereNull('posts.faculty_id');
                    if ($user->faculty_id !== null) {
                        $scope->orWhere('posts.faculty_id', $user->faculty_id);
                    }
                })
                ->orderByDesc('posts.published_at');
        }
        $page = $query->orderByDesc('posts.id')->paginate($options['perPage'] ?? 15);

        return response()->json([
            'data' => $page->getCollection()->map(fn ($post) => [
                'id' => (int) $post->id,
                'title' => $post->title,
                'content' => $post->content,
                'audience' => $post->audience,
                'faculty' => $post->faculty,
                'facultyId' => $post->faculty_id === null ? null : (int) $post->faculty_id,
                'publishedAt' => $post->published_at ? Carbon::parse($post->published_at)->toIso8601String() : null,
            ]),
            'page' => $page->currentPage(),
            'lastPage' => $page->lastPage(),
        ])->header('Cache-Control', 'no-store');
    }
}
