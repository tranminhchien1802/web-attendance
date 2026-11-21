<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('faculty_id')->nullable()->constrained('faculties')->restrictOnDelete();
            $table->enum('audience', ['all', 'student', 'lecturer']);
            $table->string('title', 200);
            $table->text('content');
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::table('lessons', function (Blueprint $table) {
            $table->index('lesson_date');
        });
    }

    public function down(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->dropIndex(['lesson_date']);
        });
        Schema::dropIfExists('announcements');
    }
};
