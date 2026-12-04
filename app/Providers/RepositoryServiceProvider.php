<?php

namespace App\Providers;

use App\Repositories\Contracts\PasswordResetLinkTokenRepositoryContract;
use App\Repositories\Eloquent\PasswordResetLinkTokenRepository;
use Illuminate\Support\ServiceProvider;

class RepositoryServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(PasswordResetLinkTokenRepositoryContract::class, PasswordResetLinkTokenRepository::class);
    }
}
