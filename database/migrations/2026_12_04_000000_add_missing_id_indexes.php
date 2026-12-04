<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->index(['model_type', 'model_id']);
        });

        $oauth = Schema::connection(config('passport.connection'));

        $oauth->table('oauth_auth_codes', function (Blueprint $table) {
            $table->index('client_id');
        });

        $oauth->table('oauth_access_tokens', function (Blueprint $table) {
            $table->index('client_id');
        });
    }

    public function down(): void
    {
        $oauth = Schema::connection(config('passport.connection'));

        $oauth->table('oauth_access_tokens', function (Blueprint $table) {
            $table->dropIndex(['client_id']);
        });

        $oauth->table('oauth_auth_codes', function (Blueprint $table) {
            $table->dropIndex(['client_id']);
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropIndex(['model_type', 'model_id']);
        });
    }
};
