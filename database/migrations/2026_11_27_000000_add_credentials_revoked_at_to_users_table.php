<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // When the user's credentials were last revoked (deactivation,
            // password reset/change, MFA reset). Web sessions that signed in
            // before this are ended on their next request, whatever the
            // session driver. Microsecond precision so a revocation and a
            // sign-in in the same second are still ordered.
            $table->timestamp('credentials_revoked_at', 6)->nullable()->after('remember_token');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('credentials_revoked_at');
        });
    }
};
