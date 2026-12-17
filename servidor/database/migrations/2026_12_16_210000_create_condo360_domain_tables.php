<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('condominiums', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('code')->unique();
            $table->string('city');
            $table->unsignedInteger('units_count')->default(0);
            $table->timestamps();
        });

        Schema::create('units', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->string('code');
            $table->string('block')->nullable();
            $table->string('number');
            $table->timestamps();

            $table->unique(['condominium_id', 'code']);
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->foreignId('condominium_id')->nullable()->after('id')->constrained('condominiums')->nullOnDelete();
            $table->foreignId('unit_id')->nullable()->after('condominium_id')->constrained('units')->nullOnDelete();
        });

        Schema::create('announcements', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->foreignId('author_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('body');
            $table->string('audience', 32)->default('all'); // all | management
            $table->boolean('pinned')->default(false);
            $table->timestamps();
        });

        Schema::create('tickets', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->foreignId('author_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('unit_id')->nullable()->constrained('units')->nullOnDelete();
            $table->string('protocol')->unique();
            $table->string('title');
            $table->string('category', 80);
            $table->string('priority', 32)->default('media'); // baixa | media | alta
            $table->string('status', 32)->default('aberto'); // aberto | em_atendimento | resolvido | encerrado
            $table->string('assignee_name')->nullable();
            $table->text('description');
            $table->timestamps();
        });

        Schema::create('common_areas', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->string('name');
            $table->unsignedInteger('capacity');
            $table->string('opening_hours');
            $table->string('description')->nullable();
            $table->timestamps();
        });

        Schema::create('reservations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->foreignId('common_area_id')->constrained('common_areas')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->date('reservation_date');
            $table->string('time_slot', 40);
            $table->string('status', 32)->default('confirmada'); // confirmada | cancelada
            $table->timestamps();

            $table->index(['condominium_id', 'common_area_id', 'reservation_date', 'time_slot'], 'reservations_slot_lookup');
        });

        Schema::create('documents', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->string('title');
            $table->string('category', 80);
            $table->string('visibility', 32)->default('public'); // public | management
            $table->text('summary')->nullable();
            $table->date('published_at');
            $table->timestamps();
        });

        Schema::create('maintenance_orders', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->string('type', 32)->default('preventiva'); // preventiva | corretiva
            $table->string('title');
            $table->text('description');
            $table->string('assignee_name');
            $table->date('due_date');
            $table->string('status', 32)->default('planejada'); // planejada | em_execucao | concluida
            $table->boolean('is_public')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenance_orders');
        Schema::dropIfExists('documents');
        Schema::dropIfExists('reservations');
        Schema::dropIfExists('common_areas');
        Schema::dropIfExists('tickets');
        Schema::dropIfExists('announcements');

        Schema::table('users', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('unit_id');
            $table->dropConstrainedForeignId('condominium_id');
        });

        Schema::dropIfExists('units');
        Schema::dropIfExists('condominiums');
    }
};
