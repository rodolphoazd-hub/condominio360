<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('condominiums', function (Blueprint $table): void {
            $table->string('cnpj', 30)->nullable()->after('city');
            $table->string('address', 255)->nullable()->after('cnpj');
            $table->string('phone', 40)->nullable()->after('address');
            $table->string('email', 140)->nullable()->after('phone');
            $table->longText('convention_text')->nullable()->after('email');
            $table->longText('internal_rules_text')->nullable()->after('convention_text');
            $table->timestamp('convention_updated_at')->nullable()->after('internal_rules_text');
        });

        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->nullable()->constrained('condominiums')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('user_name', 140);
            $table->string('module', 60);
            $table->string('action', 80);
            $table->string('description', 500);
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();

            $table->index(['condominium_id', 'module']);
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');

        Schema::table('condominiums', function (Blueprint $table): void {
            $table->dropColumn([
                'cnpj',
                'address',
                'phone',
                'email',
                'convention_text',
                'internal_rules_text',
                'convention_updated_at',
            ]);
        });
    }
};
