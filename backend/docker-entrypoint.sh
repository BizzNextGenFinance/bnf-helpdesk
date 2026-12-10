#!/bin/sh
set -e

echo "Starting BNF Helpdesk Backend..."

# Wait for database to be ready
echo "Waiting for database connection..."
until nc -z ${DB_HOST:-localhost} ${DB_PORT:-5432}; do
    echo "Database is unavailable - sleeping"
    sleep 2
done
echo "Database is available"

# Run migrations if enabled
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    echo "Running database migrations..."
    npx sequelize-cli db:migrate
    echo "Migrations completed"
fi

# Run seeders if enabled (typically only on first deploy)
if [ "${RUN_SEEDERS:-false}" = "true" ]; then
    echo "Running database seeders..."
    npx sequelize-cli db:seed:all
    echo "Seeders completed"
fi

# Start the application
echo "Starting Node.js application..."
exec node dist/app/server.js
