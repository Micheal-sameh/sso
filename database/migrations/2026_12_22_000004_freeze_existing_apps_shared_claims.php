<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** What an app received before the defaults changed, minus the fields that are no longer shareable. */
    private const WHAT_THEY_GOT = ['name', 'picture', 'email', 'phone_number', 'birthdate', 'membership_code', 'stage', 'groups'];

    /** The fields that can still be shared. */
    private const SHAREABLE = ['name', 'picture', 'email', 'phone_number', 'birthdate', 'membership_code', 'stage', 'groups', 'services'];

    public function up(): void
    {
        // Apps that were never customised now default to name / phone / membership
        // code (internal) or name (external). Existing apps keep what they get today
        // instead of silently losing fields; only the removed fields (role, status,
        // two-factor, email verified, created / updated, admin flag) stop being sent.
        DB::table('client_meta')->whereNull('shared_claims')->update(['shared_claims' => json_encode(self::WHAT_THEY_GOT)]);

        // Drop the removed fields from lists an admin had already chosen.
        DB::table('client_meta')->whereNotNull('shared_claims')->get(['id', 'shared_claims'])->each(function ($row) {
            $claims = array_values(array_intersect(json_decode($row->shared_claims, true) ?? [], self::SHAREABLE));

            DB::table('client_meta')->where('id', $row->id)->update(['shared_claims' => json_encode($claims)]);
        });
    }

    public function down(): void
    {
        // The previous defaults and the removed fields are not restored.
    }
};
