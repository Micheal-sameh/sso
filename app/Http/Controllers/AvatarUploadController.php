<?php

namespace App\Http\Controllers;

use App\Http\Requests\AvatarUploadRequest;
use App\Http\Traits\HandlesInertiaResponses;
use App\Repositories\Eloquent\AvatarUploadTokenRepository;
use App\Services\UserService;
use Inertia\Response;

class AvatarUploadController extends BaseController
{
    use HandlesInertiaResponses;

    public function __construct(
        protected UserService $userService,
        protected AvatarUploadTokenRepository $avatarUploadTokenRepository,
    ) {}

    public function show(string $token): Response
    {
        $record = $this->avatarUploadTokenRepository->findValid($token);

        if ($record === null) {
            return $this->inertia('AvatarUpload', ['status' => 'invalid']);
        }

        return $this->inertia('AvatarUpload', [
            'status' => 'form',
            'userName' => $record->user->name,
            'avatar' => $record->user->avatar_url,
            'token' => $token,
        ]);
    }

    public function update(string $token, AvatarUploadRequest $request): Response
    {
        $record = $this->avatarUploadTokenRepository->findValid($token);

        if ($record === null) {
            return $this->inertia('AvatarUpload', ['status' => 'invalid']);
        }

        // Claim the link before using it, so concurrent requests can't both succeed.
        if (! $this->avatarUploadTokenRepository->markUsed($record)) {
            return $this->inertia('AvatarUpload', ['status' => 'invalid']);
        }

        $this->userService->updateAvatar($record->user, $request->validated('avatar'));

        return $this->inertia('AvatarUpload', [
            'status' => 'success',
            'userName' => $record->user->name,
            'action' => 'uploaded',
        ]);
    }

    public function destroy(string $token): Response
    {
        $record = $this->avatarUploadTokenRepository->findValid($token);

        if ($record === null) {
            return $this->inertia('AvatarUpload', ['status' => 'invalid']);
        }

        if (! $this->avatarUploadTokenRepository->markUsed($record)) {
            return $this->inertia('AvatarUpload', ['status' => 'invalid']);
        }

        $this->userService->removeAvatar($record->user);

        return $this->inertia('AvatarUpload', [
            'status' => 'success',
            'userName' => $record->user->name,
            'action' => 'removed',
        ]);
    }
}
