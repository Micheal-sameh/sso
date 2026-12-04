<?php

namespace App\Policies;

use App\Models\Group;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class GroupPolicy
{
    public function __construct(private UserPolicy $users) {}

    /**
     * Deleting a group detaches every member (and can sign them out of
     * group-restricted apps), so it needs the same authority as detaching
     * each of them individually.
     */
    public function delete(User $actor, Group $group): Response
    {
        foreach ($group->users()->get() as $member) {
            if (($response = $this->users->manage($actor, $member))->denied()) {
                return $response;
            }
        }

        return Response::allow();
    }
}
