# syntax=docker/dockerfile:1

# Prebuilt PHP+extensions image (see Dockerfile.base)
ARG BASE_IMAGE=avarewase-auth-base:8.3

########################################
# 1) Build frontend assets (Vite/React)
########################################
FROM node:22.23.4-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY vite.config.ts tsconfig.json ./
COPY resources ./resources

ARG VITE_APP_NAME
ENV VITE_APP_NAME=$VITE_APP_NAME

RUN npm run build

########################################
# 2) Install PHP dependencies
########################################
FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN --mount=type=cache,target=/tmp/cache composer install \
        --no-dev \
        --no-scripts \
        --no-autoloader \
        --no-interaction \
        --prefer-dist \
        --ignore-platform-req=ext-exif
COPY . .
RUN composer dump-autoload --optimize --no-dev --classmap-authoritative \
    # Record which composer.lock this vendor/ was built from, so the entrypoint
    # doesn't re-run a full `composer install` on every fresh container.
    && md5sum composer.lock | cut -d' ' -f1 > vendor/.composer-lock-hash

########################################
# 3) Runtime image: php-fpm + the Laravel scheduler, managed by supervisor
#    (nginx/webserver and MySQL are expected to already run on the host)
########################################
FROM $BASE_IMAGE AS runtime

COPY --from=vendor /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY --from=vendor /app ./
COPY --from=frontend /app/public/build /opt/frontend-build

# vendor/ is masked at runtime by an anonymous volume (docker-compose.yml) that
# `docker compose up` carries over from the previous container, so it can hold
# stale packages. Keep the release's vendor/ outside that mount path so the
# entrypoint can sync it into the volume without a network `composer install`.
RUN mv vendor /opt/vendor

RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache

COPY docker/php/local.ini /usr/local/etc/php/conf.d/local.ini
COPY docker/php/www.conf /usr/local/etc/php-fpm.d/zz-www.conf
COPY docker/supervisord.conf /etc/supervisord.conf
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

EXPOSE 9000

ENTRYPOINT ["entrypoint.sh"]
CMD ["supervisord", "-c", "/etc/supervisord.conf"]
