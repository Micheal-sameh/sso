<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE client_meta MODIFY access_mode ENUM('all', 'stage', 'specific', 'group', 'all_except_users', 'service') NOT NULL DEFAULT 'all'");

        // When the mode is 'service': only members of these services may sign in,
        // and service_role (servant / student) narrows it to one role; null = any.
        Schema::table('client_meta', function (Blueprint $table) {
            $table->string('service_role', 20)->nullable()->after('access_mode');

            // Which affiliations this app is sent about a user (userinfo and the
            // user-updated webhook). Groups stay on for existing apps.
            $table->boolean('share_groups')->default(true);
            $table->boolean('share_services')->default(false);
        });

        Schema::create('client_service_access', function (Blueprint $table) {
            $table->id();
            $table->uuid('oauth_client_id');
            $table->foreign('oauth_client_id')->references('id')->on('oauth_clients')->cascadeOnDelete();
            $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['oauth_client_id', 'service_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_service_access');

        Schema::table('client_meta', function (Blueprint $table) {
            $table->dropColumn(['service_role', 'share_groups', 'share_services']);
        });

        DB::statement("UPDATE client_meta SET access_mode = 'all' WHERE access_mode = 'service'");
        DB::statement("ALTER TABLE client_meta MODIFY access_mode ENUM('all', 'stage', 'specific', 'group', 'all_except_users') NOT NULL DEFAULT 'all'");
    }
};
