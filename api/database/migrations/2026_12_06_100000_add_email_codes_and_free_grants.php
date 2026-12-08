<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('email_code')->nullable();
            $table->timestamp('email_code_expires_at')->nullable();
            $table->unsignedTinyInteger('email_code_attempts')->default(0);
            $table->timestamp('free_photo_at')->nullable();
        });

        // One row per free photo handed out. Only keyed hashes are kept (never the raw e-mail or IP), and the row
        // outlives the account, so deleting it and signing up again does not earn another free photo.
        Schema::create('free_grants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('email_hash', 64)->index();
            $table->string('ip_hash', 64)->index();
            $table->string('device_hash', 64)->nullable()->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('free_grants');
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['email_code', 'email_code_expires_at', 'email_code_attempts', 'free_photo_at']);
        });
    }
};
