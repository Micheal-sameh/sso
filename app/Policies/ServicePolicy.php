<?php

namespace App\Policies;

use App\Models\Service;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class ServicePolicy
{
    public function __construct(private UserPolicy $users) {}

    /**
     * Deleting a service removes every member from it, so it needs the same
     * authority as removing each of them individually.
     */
    public function delete(User $actor, Service $service): Response
    {
        foreach ($service->users()->get() as $member) {
            if (($response = $this->users->manage($actor, $member))->denied()) {
                return $response;
            }
        }

        return Response::allow();
    }
}
