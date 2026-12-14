<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('documents', function (Blueprint $table) {
            $table->string('original_filename')->nullable()->after('name');
            $table->string('file_extension', 10)->nullable()->after('original_filename');
            $table->unsignedBigInteger('file_size')->nullable()->after('file_extension');
            $table->unsignedInteger('unit_count')->default(0)->after('file_signature');
            $table->string('temp_file_path')->nullable()->after('unit_count');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('documents', function (Blueprint $table) {
            $table->dropColumn([
                'original_filename',
                'file_extension',
                'file_size',
                'unit_count',
                'temp_file_path',
            ]);
        });
    }
};
