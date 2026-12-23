<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['groups', 'services'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->string('abbreviation', 20)->nullable()->after('name');
            });
        }
    }

    public function down(): void
    {
        foreach (['groups', 'services'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropColumn('abbreviation');
            });
        }
    }
};
