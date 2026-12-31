#!/bin/sh
# Launch only with an explicit database and a securely supplied production key.
set -eu
: "${SECRET_KEY:?Set a strong SECRET_KEY in the hosting dashboard}"
: "${DB_NAME:?Set the persistent PostgreSQL database name}"
: "${DB_USER:?Set the persistent PostgreSQL database user}"
: "${DB_PASSWORD:?Set the persistent PostgreSQL database password}"
: "${DB_HOST:?Set the persistent PostgreSQL database host}"
export DB_PORT="${DB_PORT:-5432}"
export ALLOWED_HOSTS="${ALLOWED_HOSTS:-${RENDER_EXTERNAL_HOSTNAME:-}}"
: "${ALLOWED_HOSTS:?Set the exact public hostname in ALLOWED_HOSTS}"
export DEBUG=False
# Keep preview/demo stores out of search results until the owner enables real production indexing.
export SEO_INDEXING_ENABLED="${SEO_INDEXING_ENABLED:-False}"
cd /app/backend
python manage.py migrate --noinput
python manage.py collectstatic --noinput
exec gunicorn config.wsgi:application --bind "0.0.0.0:${PORT:-10000}" --workers 1 --threads 2 --timeout 90
