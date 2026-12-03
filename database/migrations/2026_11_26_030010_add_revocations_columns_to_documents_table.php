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
            if(!Schema::hasColumn('documents', 'document_number')) {
                $table->string('document_number')->nullable()->unique()->after('id');
            }
            if(!Schema::hasColumn('documents', 'signed_at')) {
                $table->timestamp('signed_at')->nullable()->after('status');
            }
            if(!Schema::hasColumn('documents', 'revoked_at')) {
                $table->timestamp('revoked_at')->nullable()->after('signed_at');
            }
            if(!Schema::hasColumn('documents', 'revoked_by')) {
                $table->foreignUuid('revoked_by')
                    ->nullable()
                    ->after('revoked_at')
                    ->constrained('users')
                    ->nullOnDelete();
            }
            if(!Schema::hasColumn('documents', 'revoked_reason')) {
                $table->text('revoked_reason')->nullable()->after('signed_at');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('documents', function (Blueprint $table) {
            if(Schema::hasColumn('documents', 'revoked_by')) {
                $table->dropConstrainedForeignId('revoked_by');
            }

            $columns = array_filter(
                ['document_number', 'signed_at', 'revoked_at', 'revoked_reason'],
                fn (string $column) => Schema::hasColumn('documents', $column)
            );
            
            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
