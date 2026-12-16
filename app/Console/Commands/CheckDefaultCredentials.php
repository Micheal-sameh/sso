<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use App\Services\CredentialRevocationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Finds accounts still using a password that an earlier version of this
 * repository shipped as a seeder default (and that is therefore public in
 * the git history), and optionally rotates them.
 *
 * Removing the defaults from the seeders did not change accounts that were
 * already created with them, and the entrypoint's `db:seed` never overwrites
 * an existing account, so this must be checked once on every database that
 * was seeded before the defaults were removed.
 */
class CheckDefaultCredentials extends Command
{
    protected $signature = 'security:check-default-credentials
                            {--rotate : Replace any matching password with a random one and revoke the account\'s sessions and tokens}';

    protected $description = 'Detect (and optionally rotate) accounts using a historical default seeder password';

    /** Passwords that earlier seeders or .env.example used as defaults. */
    private const KNOWN_DEFAULT_PASSWORDS = ['changeme', 'Misho$1234', 'test@avarewase'];

    /** Membership codes those seeders defaulted to. */
    private const KNOWN_DEFAULT_CODES = ['e1c1f1nr1', 'E1C1F1NR10'];

    public function handle(CredentialRevocationService $revocation): int
    {
        $candidates = User::query()
            ->with('mfa')
            ->where(fn ($q) => $q->where('role', '!=', UserRole::User->value)
                ->orWhereIn('membership_code', self::KNOWN_DEFAULT_CODES))
            ->get();

        $matches = $candidates->filter(fn (User $user) => collect(self::KNOWN_DEFAULT_PASSWORDS)
            ->contains(fn (string $password) => Hash::check($password, $user->password)));

        if ($matches->isEmpty()) {
            $this->info("No account among {$candidates->count()} checked uses a known default password.");

            return self::SUCCESS;
        }

        $this->table(
            ['id', 'membership code', 'role', 'active', 'MFA enabled'],
            $matches->map(fn (User $u) => [$u->id, $u->membership_code, $u->role->value, $u->is_active ? 'yes' : 'no', $u->mfa?->is_enabled ? 'yes' : 'no'])->all(),
        );

        if (! $this->option('rotate')) {
            $this->error('These accounts use a password that is public in the git history. Re-run with --rotate, then issue each owner a reset link from the admin panel.');

            return self::FAILURE;
        }

        foreach ($matches as $user) {
            $user->forceFill(['password' => Str::password(40)])->save();
            $revocation->revokeAll($user, removePasskeys: true);
        }

        $this->warn("Rotated {$matches->count()} account(s) to a random password and revoked their sessions and tokens. Issue each owner a password reset link, and review the audit log for actions taken by these accounts.");

        return self::SUCCESS;
    }
}
