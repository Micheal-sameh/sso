<?php

namespace App\Console\Commands;

use App\Enums\ClientAccessMode;
use App\Models\ClientMeta;
use App\Repositories\Eloquent\ClientMetaRepository;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * One-time: moves every app that uses a single-target access mode (stage,
 * specific users, group or service) to "Selected people", the mode where the
 * stage, user, group and service lists are combined.
 *
 * Who may sign in does not change. In the single-target modes only that mode's
 * list is read, but in "Selected people" every list is read, so a list the app
 * is not using (left over from an earlier mode) would start letting people in.
 * So each app keeps only its own list and the others are cleared, and the
 * command reports any it had to clear.
 *
 * Run `--dry-run` first. Apps already on "all", "all except users" or
 * "Selected people" are not touched.
 */
class ConvertClientsToSelectedAccess extends Command
{
    protected $signature = 'clients:convert-to-selected
                            {--dry-run : Show what would change without changing anything}
                            {--force : Do not ask for confirmation}';

    protected $description = 'One-time: convert single-target OAuth client access modes to "Selected people"';

    /** The mode's own list, and the lists it must not carry into "Selected people". */
    private const LISTS = ['stage' => 'stages', 'specific' => 'allowedUsers', 'group' => 'groups', 'service' => 'services'];

    public function handle(ClientMetaRepository $clients): int
    {
        $legacy = ClientMeta::query()
            ->whereIn('access_mode', array_keys(self::LISTS))
            ->with(['stages', 'allowedUsers', 'groups', 'services'])
            ->orderBy('app_name')
            ->get();

        if ($legacy->isEmpty()) {
            $this->info('No apps use a single-target access mode. Nothing to convert.');

            return self::SUCCESS;
        }

        $rows = $legacy->map(function (ClientMeta $meta) {
            $own = self::LISTS[$meta->access_mode->value];
            $stale = collect(self::LISTS)->except($meta->access_mode->value)
                ->filter(fn (string $relation) => $meta->{$relation}->isNotEmpty())
                ->map(fn (string $relation) => $relation.' ('.$meta->{$relation}->count().')');

            return [
                $meta->app_name,
                $meta->access_mode->value,
                $meta->{$own}->count().' '.$own,
                $stale->isEmpty() ? '-' : $stale->implode(', '),
            ];
        });

        $this->table(['App', 'Current mode', 'Keeps', 'Leftover lists to clear'], $rows->all());

        if ($this->option('dry-run')) {
            $this->info($legacy->count().' app(s) would be converted to "Selected people". Nothing was changed.');

            return self::SUCCESS;
        }

        if (! $this->option('force') && ! $this->confirm('Convert '.$legacy->count().' app(s) to "Selected people"?')) {
            $this->warn('Cancelled. Nothing was changed.');

            return self::FAILURE;
        }

        DB::transaction(function () use ($legacy, $clients) {
            foreach ($legacy as $meta) {
                $own = self::LISTS[$meta->access_mode->value];

                // Clear every list the app was not using, so converting cannot widen access.
                foreach (self::LISTS as $relation) {
                    if ($relation !== $own) {
                        $meta->{$relation}()->sync([]);
                    }
                }

                // The role limit only means something for the service list.
                $clients->update($meta, [
                    'access_mode' => ClientAccessMode::Selected,
                    'service_role' => $meta->access_mode === ClientAccessMode::Service ? $meta->service_role : null,
                ]);
            }
        });

        $this->info($legacy->count().' app(s) converted to "Selected people". Who may sign in is unchanged.');

        return self::SUCCESS;
    }
}
