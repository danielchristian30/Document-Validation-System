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
        Schema::create('document_units', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('document_id')
                ->constrained('documents')
                ->cascadeOnDelete();
            $table->unsignedInteger('unit_index');
            $table->string('unit_type', 20);
            $table->string('unit_label');
            $table->string('unit_hash', 64);
            $table->text('unit_content');
            $table->timestamps();

            $table->unique(['document_id', 'unit_index']);
            $table->index('unit_hash');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('document_units');
    }
};
