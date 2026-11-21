<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('classes', function (Blueprint $table) {
            $table->unsignedSmallInteger('attendance_total_periods')->nullable();
            $table->unsignedTinyInteger('absence_threshold')->default(20);
            $table->boolean('count_excused_absences')->default(false);
        });

        Schema::table('lessons', function (Blueprint $table) {
            $table->time('starts_at')->nullable();
            $table->time('ends_at')->nullable();
        });

        Schema::table('teaching_journals', function (Blueprint $table) {
            $table->text('homework')->nullable();
        });

        Schema::create('class_grades', function (Blueprint $table) {
            $table->foreignId('class_student_id')->constrained('class_students')->cascadeOnDelete();
            $table->primary('class_student_id');
            $table->decimal('process', 4, 2)->nullable();
            $table->decimal('exam', 4, 2)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('class_grades');

        Schema::table('teaching_journals', fn (Blueprint $table) => $table->dropColumn('homework'));
        Schema::table('lessons', fn (Blueprint $table) => $table->dropColumn(['starts_at', 'ends_at']));
        Schema::table('classes', fn (Blueprint $table) => $table->dropColumn([
            'attendance_total_periods', 'absence_threshold', 'count_excused_absences',
        ]));
    }
};
