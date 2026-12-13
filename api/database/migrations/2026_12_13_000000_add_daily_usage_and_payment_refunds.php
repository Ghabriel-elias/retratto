<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Photos generated per day for the whole site. Counted apart from the photos table because photos get
        // deleted (by their owner, with the account, after 48 hours), and a deleted photo was still paid to the AI.
        Schema::create('daily_usage', function (Blueprint $table) {
            $table->date('day')->primary();
            $table->unsignedInteger('photos')->default(0);
        });

        // When the credits of a refunded or charged-back Pix were taken back, so it happens only once.
        Schema::table('payments', function (Blueprint $table) {
            $table->timestamp('refunded_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_usage');
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn('refunded_at');
        });
    }
};
