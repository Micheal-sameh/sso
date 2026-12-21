<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 'selected': stages, users, groups and services chosen together; anyone
        // matching any of them may sign in. The single-target modes keep working.
        DB::statement("ALTER TABLE client_meta MODIFY access_mode ENUM('all', 'stage', 'specific', 'group', 'all_except_users', 'service', 'selected') NOT NULL DEFAULT 'all'");
    }

    public function down(): void
    {
        DB::statement("UPDATE client_meta SET access_mode = 'all' WHERE access_mode = 'selected'");
        DB::statement("ALTER TABLE client_meta MODIFY access_mode ENUM('all', 'stage', 'specific', 'group', 'all_except_users', 'service') NOT NULL DEFAULT 'all'");
    }
};
