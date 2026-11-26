#!/bin/sh
set -e

cd /var/www/html

# public/build is bind-mounted from the host (for host nginx to serve
# directly), so the freshly compiled assets baked into the image must be
# copied over it here rather than relying on the image's own copy.
# (public/build is its own mount point, so empty it rather than removing it.)
mkdir -p public/build
find public/build -mindepth 1 -delete
cp -r /opt/frontend-build/. public/build/

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_USERNAME="${DB_USERNAME:-root}"
DB_PASSWORD="${DB_PASSWORD:-}"

# Only re-run composer install when composer.lock actually changed (e.g. a new
# package was added on the host), since vendor/ persists across restarts in
# its own volume and a full install on every boot would be wasted work.
LOCK_HASH_FILE="vendor/.composer-lock-hash"
CURRENT_LOCK_HASH=$(md5sum composer.lock 2>/dev/null | cut -d' ' -f1)

if [ ! -f "$LOCK_HASH_FILE" ] || [ "$(cat "$LOCK_HASH_FILE" 2>/dev/null)" != "$CURRENT_LOCK_HASH" ]; then
    echo "composer.lock changed, running composer install..."
    composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader
    echo "$CURRENT_LOCK_HASH" > "$LOCK_HASH_FILE"
else
    echo "composer.lock unchanged, skipping composer install."
fi

echo "Waiting for database at ${DB_HOST}:${DB_PORT}..."
until php -r "new PDO('mysql:host=${DB_HOST};port=${DB_PORT}', '${DB_USERNAME}', '${DB_PASSWORD}');" >/dev/null 2>&1; do
    sleep 2
done
echo "Database is up."

if [ -z "$APP_KEY" ]; then
    # The source tree is mounted read-only, so the key can't be written to .env here.
    echo "ERROR: APP_KEY is not set. Run 'php artisan key:generate' on the host and restart." >&2
    exit 1
fi

if [ ! -f storage/oauth-private.key ] || [ ! -f storage/oauth-public.key ]; then
    echo "Generating Passport encryption keys..."
    php artisan passport:keys --force
fi

php artisan migrate --force

# The super admin seeder is not idempotent (plain User::create), so this only
# succeeds meaningfully on a fresh database; later runs fail on the unique
# constraint and are ignored rather than crashing the container.
php artisan db:seed --force || true

# The source tree is mounted read-only, so the link must already exist on the
# host (run `php artisan storage:link` once there); don't crash if it can't be made.
if [ ! -L public/storage ]; then
    php artisan storage:link || echo "WARNING: public/storage link missing; run storage:link on the host."
fi

# Rebuild config/route/view/event caches for this release (clearing first so a
# stale cache from a previous image never survives a deploy).
php artisan optimize:clear
php artisan optimize

exec "$@"
