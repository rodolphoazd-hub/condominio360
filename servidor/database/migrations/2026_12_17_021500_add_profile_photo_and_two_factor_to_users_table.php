<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('avatar_path')->nullable()->after('unit_id');
            $table->string('two_factor_method', 32)->nullable()->after('remember_token');
            $table->text('two_factor_secret')->nullable()->after('two_factor_method');
            $table->timestamp('two_factor_confirmed_at')->nullable()->after('two_factor_secret');
            $table->string('two_factor_email_code', 12)->nullable()->after('two_factor_confirmed_at');
            $table->timestamp('two_factor_email_expires_at')->nullable()->after('two_factor_email_code');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn([
                'avatar_path',
                'two_factor_method',
                'two_factor_secret',
                'two_factor_confirmed_at',
                'two_factor_email_code',
                'two_factor_email_expires_at',
            ]);
        });
    }
};
