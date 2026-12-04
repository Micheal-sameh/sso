<?php

namespace App\Policies;

use App\Models\Family;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class FamilyPolicy
{
    public function __construct(private UserPolicy $users) {}

    /**
     * Deleting a family unlinks every member, so it needs the same authority
     * as removing each of them individually.
     */
    public function delete(User $actor, Family $family): Response
    {
        foreach ($family->users()->get() as $member) {
            if (($response = $this->users->manage($actor, $member))->denied()) {
                return $response;
            }
        }

        return Response::allow();
    }
}
