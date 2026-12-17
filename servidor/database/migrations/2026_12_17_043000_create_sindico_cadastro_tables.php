<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suppliers', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->string('name', 140);
            $table->string('category', 60);
            $table->string('document', 30)->nullable();
            $table->string('contact_name', 120)->nullable();
            $table->string('phone', 40);
            $table->string('email', 140)->nullable();
            $table->string('status', 20)->default('ativo');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['condominium_id', 'category']);
        });

        Schema::create('employees', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->string('name', 140);
            $table->string('role_title', 80);
            $table->string('shift', 40)->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('email', 140)->nullable();
            $table->string('document', 30)->nullable();
            $table->date('hired_at')->nullable();
            $table->string('status', 20)->default('ativo');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['condominium_id', 'status']);
        });

        Schema::create('pets', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->foreignId('unit_id')->nullable()->constrained('units')->nullOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('species', 30); // cachorro, gato, ave, outro
            $table->string('breed', 80)->nullable();
            $table->string('size', 20)->default('pequeno'); // pequeno, medio, grande
            $table->string('color', 50)->nullable();
            $table->boolean('vaccinated')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['condominium_id', 'species']);
            $table->index(['user_id', 'condominium_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pets');
        Schema::dropIfExists('employees');
        Schema::dropIfExists('suppliers');
    }
};
