<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->decimal('reference_latitude', 9, 6)->nullable();
            $table->decimal('reference_longitude', 9, 6)->nullable();
        });

        Schema::table('attendance_logs', function (Blueprint $table) {
            $table->decimal('latitude', 9, 6)->nullable();
            $table->decimal('longitude', 9, 6)->nullable();
            $table->decimal('location_accuracy', 11, 2)->nullable();
            $table->unsignedInteger('location_distance')->nullable();
            $table->timestamp('location_recorded_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('attendance_logs', fn (Blueprint $table) => $table->dropColumn([
            'latitude', 'longitude', 'location_accuracy', 'location_distance', 'location_recorded_at',
        ]));
        Schema::table('attendance_sessions', fn (Blueprint $table) => $table->dropColumn([
            'reference_latitude', 'reference_longitude',
        ]));
    }
};
