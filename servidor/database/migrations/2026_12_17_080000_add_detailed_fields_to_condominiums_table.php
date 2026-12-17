<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('condominiums', function (Blueprint $table): void {
            $table->string('short_name', 40)->nullable()->after('name');
            $table->string('building_type', 30)->default('vertical')->after('cnpj');
            $table->string('municipal_registration', 60)->nullable()->after('building_type');
            $table->decimal('land_area_m2', 12, 2)->nullable()->after('municipal_registration');
            $table->string('zip_code', 15)->nullable()->after('address');
            $table->string('state', 2)->nullable()->after('city');
            $table->string('ibge_code', 15)->nullable()->after('state');
            $table->string('contact_name', 120)->nullable()->after('ibge_code');
            $table->unsignedTinyInteger('billing_due_day')->nullable()->after('email');
            $table->decimal('reserve_fund_percent', 5, 2)->nullable()->after('billing_due_day');
            $table->json('individual_utilities')->nullable()->after('reserve_fund_percent');
        });
    }

    public function down(): void
    {
        Schema::table('condominiums', function (Blueprint $table): void {
            $table->dropColumn([
                'short_name',
                'building_type',
                'municipal_registration',
                'land_area_m2',
                'zip_code',
                'state',
                'ibge_code',
                'contact_name',
                'billing_due_day',
                'reserve_fund_percent',
                'individual_utilities',
            ]);
        });
    }
};
