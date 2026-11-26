<?php

namespace App\Traits;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

trait HasAuditLog
{
    public static function bootHasAuditLog(): void
    {
        static::created(function (Model $model) {
            static::writeAuditLog($model, 'created', null, $model->getAttributes());
        });

        static::updated(function (Model $model) {
            static::writeAuditLog($model, 'updated', $model->getOriginal(), $model->getChanges());
        });

        static::deleted(function (Model $model) {
            static::writeAuditLog($model, 'deleted', $model->getAttributes(), null);
        });
    }

    protected static function writeAuditLog(Model $model, string $action, ?array $oldValues, ?array $newValues): void
    {
        // Never copy secrets (password hash, remember token, ...) into the
        // audit trail: keep only that they changed, not their values.
        $redact = fn (?array $values) => $values === null ? null : array_map(
            fn ($value) => '[redacted]',
            array_intersect_key($values, array_flip($model->getHidden())),
        ) + array_diff_key($values, array_flip($model->getHidden()));

        $oldValues = $redact($oldValues);
        $newValues = $redact($newValues);

        try {
            AuditLog::create([
                'user_id' => Auth::id(),
                'action' => $action,
                'model_type' => static::class,
                'model_id' => $model->getKey(),
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'ip_address' => request()?->ip(),
                'user_agent' => request()?->userAgent(),
            ]);
        } catch (\Throwable) {
            // Never let audit logging break the main operation.
        }
    }
}
