<?php

namespace App\Policies;

use App\Models\User;

class ExternalSyncClientPolicy
{
    /**
     * Letting an OAuth client create/modify users is privileged: super admins only.
     */
    public function manage(User $actor): bool
    {
        return (bool) $actor->role?->isSuperAdmin();
    }
}
