#!/bin/bash
# ============================================
# BNF Helpdesk - Local Production Deployment
# ============================================
#
# This script deploys the application locally using docker-compose
# for testing before AWS deployment.
#
# Usage: ./deploy-local.sh [action]
#   action: up|down|restart|logs|status (default: up)

set -e

ACTION=${1:-up}
PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
COMPOSE_FILE="${PROJECT_ROOT}/docker-compose.prod.yml"
ENV_FILE="${PROJECT_ROOT}/.env.prod"

echo "============================================"
echo "BNF Helpdesk - Local Production Deployment"
echo "============================================"
echo "Action: $ACTION"
echo "============================================"

# Check for required env file
if [ ! -f "$ENV_FILE" ]; then
    echo "Error: .env.prod not found!"
    echo "Please copy .env.prod.example to .env.prod and fill in values."
    exit 1
fi

cd "$PROJECT_ROOT"

case $ACTION in
    up)
        echo "Starting services..."
        docker-compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d --build
        echo ""
        echo "Services started. Waiting for health checks..."
        sleep 10
        docker-compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps
        echo ""
        echo "Checking health endpoints..."
        echo "Backend: $(curl -s http://localhost:3000/health | head -c 100)..."
        echo "AI Engine: $(curl -s http://localhost:8000/health | head -c 100)..."
        echo "Frontend: $(curl -s -o /dev/null -w '%{http_code}' http://localhost:80/health)"
        ;;
    down)
        echo "Stopping services..."
        docker-compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" down
        ;;
    restart)
        echo "Restarting services..."
        docker-compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" restart
        ;;
    logs)
        docker-compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" logs -f
        ;;
    status)
        docker-compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps
        ;;
    *)
        echo "Unknown action: $ACTION"
        echo "Valid actions: up, down, restart, logs, status"
        exit 1
        ;;
esac

echo ""
echo "Done!"
