<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** The second-factor method an admin chose for the user; null means the default (authenticator app). */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('mfa_method', 20)->nullable()->after('requires_data_update');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('mfa_method');
        });
    }
};
