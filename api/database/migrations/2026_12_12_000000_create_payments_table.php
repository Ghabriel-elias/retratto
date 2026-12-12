<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Pix purchases of credits. Rows outlive the account (user_id goes null) because sales records must be
        // kept for tax purposes.
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('package', 20);
            $table->unsignedInteger('credits');
            $table->unsignedInteger('amount');
            $table->string('status', 20)->default('pending');
            $table->string('mp_id')->nullable()->unique();
            $table->text('qr_code')->nullable();
            $table->longText('qr_code_base64')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('credited_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
