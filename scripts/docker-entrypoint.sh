#!/bin/sh
set -eu

attempt=1
until /app/hub migrate --force; do
    if [ "$attempt" -ge 30 ]; then
        echo "database migrations failed after ${attempt} attempts" >&2
        exit 1
    fi
    echo "database not ready, retrying migrations (attempt ${attempt}/30)..." >&2
    attempt=$((attempt + 1))
    sleep 2
done

# The seeder is idempotent: it creates the bootstrap admin only when the phone
# is missing and adds default categories only when absent.
/app/hub db:seed --force

exec /app/hub serve
