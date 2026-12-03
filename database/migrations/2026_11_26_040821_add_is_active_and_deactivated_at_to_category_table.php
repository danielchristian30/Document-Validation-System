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
        Schema::table('categories', function (Blueprint $table) {
            if(!Schema::hasColumn('categories', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('name');
            }
            if(!Schema::hasColumn('categories', 'deactivated_at')) {
                $table->timestamp('deactivated_at')->nullable()->after('is_active');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $columns = array_filter(
                ['is_active', 'deactivated_at'],
                fn (string $column) => Schema::hasColumn('categories', $column)
            );

            if(!empty ($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
