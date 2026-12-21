<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** What an app received before the choice existed: every claim except services. */
    private const DEFAULTS = [
        'name', 'picture', 'email', 'email_verified', 'phone_number', 'birthdate', 'membership_code',
        'role', 'is_active', 'is_admin', 'mfa_enabled', 'stage', 'groups', 'created_at', 'updated_at',
    ];

    public function up(): void
    {
        // The user fields an app is sent. null = never customised = the defaults;
        // an empty list means the app is sent nothing beyond `sub`.
        Schema::table('client_meta', function (Blueprint $table) {
            $table->json('shared_claims')->nullable()->after('service_role');
        });

        // Carry over the groups / services switches where they were changed.
        DB::table('client_meta')
            ->where(fn ($query) => $query->where('share_groups', false)->orWhere('share_services', true))
            ->get(['id', 'share_groups', 'share_services'])
            ->each(function ($row) {
                $claims = array_values(array_diff(self::DEFAULTS, $row->share_groups ? [] : ['groups']));

                if ($row->share_services) {
                    $claims[] = 'services';
                }

                DB::table('client_meta')->where('id', $row->id)->update(['shared_claims' => json_encode($claims)]);
            });

        Schema::table('client_meta', function (Blueprint $table) {
            $table->dropColumn(['share_groups', 'share_services']);
        });
    }

    public function down(): void
    {
        Schema::table('client_meta', function (Blueprint $table) {
            $table->boolean('share_groups')->default(true);
            $table->boolean('share_services')->default(false);
        });

        DB::table('client_meta')->whereNotNull('shared_claims')->get(['id', 'shared_claims'])->each(function ($row) {
            $claims = json_decode($row->shared_claims, true) ?? [];

            DB::table('client_meta')->where('id', $row->id)->update([
                'share_groups' => in_array('groups', $claims, true),
                'share_services' => in_array('services', $claims, true),
            ]);
        });

        Schema::table('client_meta', function (Blueprint $table) {
            $table->dropColumn('shared_claims');
        });
    }
};
