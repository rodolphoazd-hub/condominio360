<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('condominium_id')->constrained('condominiums')->cascadeOnDelete();
            $table->foreignId('unit_id')->nullable()->constrained('units')->nullOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 20); // carro, moto, bicicleta
            $table->string('brand', 80)->nullable();
            $table->string('model', 100);
            $table->string('color', 50);
            $table->string('plate', 30)->nullable();
            $table->string('parking_spot', 50)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['condominium_id', 'type']);
            $table->index(['user_id', 'condominium_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};
