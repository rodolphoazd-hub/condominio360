<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('announcements', function (Blueprint $table): void {
            $table->string('category', 60)->default('Aviso geral')->after('body');
            $table->string('target_type', 30)->default('all')->after('audience');
            $table->json('target_blocks')->nullable()->after('target_type');
            $table->json('target_roles')->nullable()->after('target_blocks');
            $table->json('channels')->nullable()->after('target_roles');
            $table->boolean('require_read_confirmation')->default(false)->after('pinned');
            $table->timestamp('scheduled_at')->nullable()->after('require_read_confirmation');
        });
    }

    public function down(): void
    {
        Schema::table('announcements', function (Blueprint $table): void {
            $table->dropColumn([
                'category',
                'target_type',
                'target_blocks',
                'target_roles',
                'channels',
                'require_read_confirmation',
                'scheduled_at',
            ]);
        });
    }
};
