<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('occurrences', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->foreignId('unit_id')->nullable()->constrained('units')->nullOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('protocol', 30)->unique();
            $table->string('category', 60);
            $table->string('title', 180);
            $table->text('description');
            $table->string('location', 120)->nullable();
            $table->date('occurred_at');
            $table->string('status', 30)->default('registrada');
            $table->text('management_response')->nullable();
            $table->timestamps();

            $table->index(['condominium_id', 'status']);
            $table->index(['user_id', 'condominium_id']);
        });

        Schema::create('useful_contacts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('category', 60);
            $table->string('phone', 40);
            $table->string('whatsapp', 40)->nullable();
            $table->string('hours', 80)->nullable();
            $table->string('notes', 255)->nullable();
            $table->boolean('is_emergency')->default(false);
            $table->timestamps();

            $table->index(['condominium_id', 'category']);
        });

        Schema::create('move_requests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->foreignId('unit_id')->nullable()->constrained('units')->nullOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 20); // entrada, saida
            $table->date('move_date');
            $table->string('time_slot', 40);
            $table->string('carrier_name', 120)->nullable();
            $table->string('carrier_phone', 40)->nullable();
            $table->text('notes')->nullable();
            $table->string('status', 30)->default('pendente');
            $table->text('management_notes')->nullable();
            $table->timestamps();

            $table->index(['condominium_id', 'status']);
            $table->index(['user_id', 'condominium_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('move_requests');
        Schema::dropIfExists('useful_contacts');
        Schema::dropIfExists('occurrences');
    }
};
