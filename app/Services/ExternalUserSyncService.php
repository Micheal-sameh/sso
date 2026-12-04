<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Exceptions\Auth\OAuthClientException;
use App\Models\AuditLog;
use App\Models\ExternalSyncClient;
use App\Models\Group;
use App\Models\Stage;
use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;

class ExternalUserSyncService
{
    public function __construct(
        protected ClientRepository $clientRepository,
        protected OAuthClientService $oauthClientService,
        protected CredentialRevocationService $credentialRevocationService,
        protected EmailVerificationService $emailVerificationService,
    ) {}

    /**
     * Create or update a user (matched by membership code) on behalf of a
     * registered OAuth client, together with their stage and group memberships.
     * Roles are never touched: new users are always plain `user`s.
     *
     * Stages are matched by code (created if unknown, using `stage_name` or the
     * code as the display name); groups are matched by name and created if missing.
     * `groups`, when present, replaces the user's memberships.
     *
     * @return array{user: User, created: bool}
     *
     * @throws OAuthClientException
     * @throws ValidationException
     */
    public function sync(string $clientId, string $clientSecret, array $data): array
    {
        $client = $this->authenticateClient($clientId, $clientSecret);

        return DB::transaction(function () use ($data, $client): array {
            $user = $this->findSyncableUser($data['membership_code']);
            $created = $user === null;
            $emailBefore = $user?->email;

            $this->assertEmailAvailable($data['email'] ?? null, $user);
            $this->assertEmailNotReplaced($data['email'] ?? null, $user);

            if ($created && empty($data['name'])) {
                throw ValidationException::withMessages(['name' => 'The name field is required when creating a user.']);
            }

            $attributes = array_intersect_key($data, array_flip(['name', 'email', 'phone', 'date_of_birth', 'is_active']));
            $stageId = $this->resolveStageId($data, $created);

            if ($stageId !== null) {
                $attributes['stage_id'] = $stageId;
            }

            $user = $created
                ? $this->createUser($data['membership_code'], $attributes)
                : $this->updateUser($user, $attributes);

            if (array_key_exists('groups', $data)) {
                $this->syncGroups($user, $data['groups']);
            }

            $user = $user->fresh(['stage', 'groups']);

            // An email set by sync (new user, or one that had none) is not
            // proof of ownership: ask the member to confirm it.
            if (empty($emailBefore) && ! empty($user->email)) {
                $this->emailVerificationService->send($user);
            }

            $this->recordAudit($client, $user, $data, $created);

            if (! $created) {
                // A new stage or group set can take away access to some apps.
                // Revoke first, so the profile push below only reaches apps
                // the user can still use.
                $this->oauthClientService->revokeLostAccess($user);

                $this->oauthClientService->notifyClientsUserUpdated($user);
            }

            return ['user' => $user, 'created' => $created];
        });
    }

    /**
     * @throws OAuthClientException
     */
    private function authenticateClient(string $clientId, string $clientSecret): Client
    {
        $client = $this->clientRepository->find($clientId);

        if ($client === null || $client->revoked || ! Hash::check($clientSecret, $client->secret)) {
            throw new OAuthClientException(__('messages.invalid_client_credentials'));
        }

        // Valid credentials alone are not enough: only explicitly allowlisted clients may sync users.
        if (! ExternalSyncClient::isAllowed((string) $client->getKey())) {
            throw OAuthClientException::forbidden(__('messages.sync_client_not_allowed'));
        }

        return $client;
    }

    /**
     * The existing user with this membership code, or null when it is a new one.
     *
     * @throws OAuthClientException
     * @throws ValidationException
     */
    private function findSyncableUser(string $membershipCode): ?User
    {
        $user = User::withTrashed()->where('membership_code', $membershipCode)->first();

        if ($user === null) {
            return null;
        }

        // Never silently modify (or shadow) a deleted account.
        if ($user->trashed()) {
            throw ValidationException::withMessages(['membership_code' => 'This membership code belongs to a deleted user.']);
        }

        // Only plain users may be modified from outside; never admins, secretaries or super admins.
        if (! $this->isPlainUser($user)) {
            throw OAuthClientException::forbidden(__('messages.sync_privileged_user'));
        }

        return $user;
    }

    /**
     * The stage to set: the one named by code (created if unknown), the first stage
     * for a new user who names none, or null to leave an existing user's stage alone.
     *
     * @throws ValidationException
     */
    private function resolveStageId(array $data, bool $creating): ?int
    {
        if (! empty($data['stage'])) {
            return Stage::firstOrCreate(
                ['code' => $data['stage']],
                ['name' => $data['stage_name'] ?? $data['stage']],
            )->id;
        }

        if (! $creating) {
            return null;
        }

        $stageId = Stage::query()->orderBy('sort_order')->value('id');

        if ($stageId === null) {
            throw ValidationException::withMessages(['stage' => 'A stage is required when creating a user.']);
        }

        return $stageId;
    }

    private function createUser(string $membershipCode, array $attributes): User
    {
        $user = new User([
            ...$attributes,
            'membership_code' => $membershipCode,
            'uuid' => Str::uuid()->toString(),
            // Never synced from outside: random and unusable until the
            // user sets their own via a reset link.
            'password' => Str::random(40),
            'role' => UserRole::User,
        ]);
        $user->save();

        return $user;
    }

    private function updateUser(User $user, array $attributes): User
    {
        $wasActive = $user->is_active;

        $user->fill($attributes)->save();

        // A deactivated account must lose access it already holds (tokens,
        // sessions), exactly as when an admin deactivates it in the panel.
        if ($wasActive && ! $user->is_active) {
            $this->credentialRevocationService->revokeAll($user);
        }

        return $user;
    }

    /**
     * Replace the user's memberships with these groups, creating any that are missing.
     *
     * @param  array<int, string>  $names
     */
    private function syncGroups(User $user, array $names): void
    {
        // Names that differ only in case are one group; without this, a new name
        // sent twice ('Choir', 'choir') would miss the lookup and be created twice.
        $names = collect($names)->unique(fn (string $name) => mb_strtolower($name))->values()->all();

        // One lookup for every name instead of a firstOrCreate per group. Keyed
        // case-insensitively, as the column's collation matches names.
        $existing = Group::query()->whereIn('name', $names)->get(['id', 'name'])
            ->keyBy(fn (Group $group) => mb_strtolower($group->name));

        $groupIds = collect($names)
            ->map(fn (string $name) => $existing->get(mb_strtolower($name))?->id
                ?? Group::create(['name' => $name])->id)
            ->unique()
            ->all();

        // sync() inserts new memberships one row at a time; attach() takes them in one insert.
        $current = $user->groups()->pluck('groups.id')->all();
        $toDetach = array_diff($current, $groupIds);
        $toAttach = array_diff($groupIds, $current);

        if ($toDetach !== []) {
            $user->groups()->detach($toDetach);
        }

        if ($toAttach !== []) {
            $user->groups()->attach($toAttach);
        }
    }

    /**
     * The model's own audit rows carry no actor (no logged-in user), so
     * record which OAuth client made this change and which fields it sent.
     */
    private function recordAudit(Client $client, User $user, array $data, bool $created): void
    {
        AuditLog::create([
            'user_id' => null,
            'action' => $created ? 'external_sync_created' : 'external_sync_updated',
            'model_type' => User::class,
            'model_id' => $user->getKey(),
            'old_values' => null,
            'new_values' => [
                'client_id' => (string) $client->getKey(),
                'fields' => array_keys(Arr::except($data, ['membership_code'])),
                'groups' => $user->groups->pluck('name')->all(),
            ],
            'ip_address' => request()?->ip(),
            'user_agent' => request()?->userAgent(),
        ]);
    }

    private function isPlainUser(User $user): bool
    {
        return $user->role === UserRole::User
            && $user->roles->pluck('name')->diff([UserRole::User->value])->isEmpty();
    }

    /**
     * A sync client may set the email of a new user, or of an existing user who
     * has none, but never replace one: the email is where password-reset links
     * go, so changing it would let the client reset the password and take the
     * account over. Email changes for existing users go through an admin.
     *
     * @throws ValidationException
     */
    private function assertEmailNotReplaced(?string $email, ?User $existing): void
    {
        if (empty($email) || $existing === null || empty($existing->email)) {
            return;
        }

        if (strcasecmp($existing->email, $email) !== 0) {
            throw ValidationException::withMessages([
                'email' => 'The email of an existing user cannot be changed through sync; ask an administrator.',
            ]);
        }
    }

    private function assertEmailAvailable(?string $email, ?User $existing): void
    {
        if (empty($email)) {
            return;
        }

        $taken = User::withTrashed()
            ->where('email', $email)
            ->when($existing, fn ($q) => $q->where('id', '!=', $existing->id))
            ->exists();

        if ($taken) {
            throw ValidationException::withMessages(['email' => 'The email has already been taken.']);
        }
    }
}
