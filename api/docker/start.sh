#!/bin/sh
set -e

# Render can generate a random secret (APP_KEY_SEED); Laravel expects it as "base64:<32 bytes>".
if [ -z "$APP_KEY" ] && [ -n "$APP_KEY_SEED" ]; then
  export APP_KEY="base64:$APP_KEY_SEED"
fi

php artisan app:ensure-schema
php artisan migrate --force
# The free instance sleeps when idle, so every boot also clears photos past the 72 h window.
php artisan app:purge-photos
php artisan config:cache
php artisan route:cache

exec frankenphp php-server --root public/ --listen ":${PORT:-8080}"
