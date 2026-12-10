#!/bin/bash
# ============================================
# BNF Helpdesk - Build and Push Docker Images
# ============================================
#
# Usage: ./build-push.sh [environment] [service]
#   environment: dev|prod (default: dev)
#   service: backend|ai-engine|frontend|all (default: all)
#
# Example:
#   ./build-push.sh prod backend
#   ./build-push.sh prod all

set -e

# Configuration
ENVIRONMENT=${1:-dev}
SERVICE=${2:-all}
PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

# Load environment variables
ENV_FILE="${PROJECT_ROOT}/.env.${ENVIRONMENT}"
if [ -f "$ENV_FILE" ]; then
    source "$ENV_FILE"
fi

# Defaults
AWS_REGION=${AWS_REGION:-ap-south-1}
ECR_REGISTRY=${ECR_REGISTRY:-""}
IMAGE_TAG=${IMAGE_TAG:-$(git rev-parse --short HEAD 2>/dev/null || echo "latest")}

echo "============================================"
echo "BNF Helpdesk - Docker Build & Push"
echo "============================================"
echo "Environment: $ENVIRONMENT"
echo "Service: $SERVICE"
echo "Image Tag: $IMAGE_TAG"
echo "ECR Registry: ${ECR_REGISTRY:-'(local build only)'}"
echo "============================================"

# Build function
build_service() {
    local service=$1
    local context="${PROJECT_ROOT}/${service}"
    local image_name="bnf-helpdesk-${service}"

    echo ""
    echo "Building ${service}..."

    if [ "$service" = "frontend" ]; then
        docker build \
            --build-arg VITE_API_BASE_URL="${VITE_API_BASE_URL:-http://localhost:3000}" \
            --build-arg VITE_WS_URL="${VITE_WS_URL:-ws://localhost:3000}" \
            -t "${image_name}:${IMAGE_TAG}" \
            -t "${image_name}:latest" \
            -f "${context}/Dockerfile" \
            "${context}"
    else
        docker build \
            -t "${image_name}:${IMAGE_TAG}" \
            -t "${image_name}:latest" \
            -f "${context}/Dockerfile" \
            "${context}"
    fi

    echo "✓ Built ${image_name}:${IMAGE_TAG}"

    # Push to ECR if registry is configured
    if [ -n "$ECR_REGISTRY" ]; then
        push_to_ecr "$service" "$image_name"
    fi
}

# Push to ECR function
push_to_ecr() {
    local service=$1
    local image_name=$2
    local ecr_image="${ECR_REGISTRY}/${service}"

    echo ""
    echo "Pushing ${service} to ECR..."

    # Login to ECR
    aws ecr get-login-password --region "$AWS_REGION" | \
        docker login --username AWS --password-stdin "$ECR_REGISTRY"

    # Tag for ECR
    docker tag "${image_name}:${IMAGE_TAG}" "${ecr_image}:${IMAGE_TAG}"
    docker tag "${image_name}:latest" "${ecr_image}:latest"

    # Push
    docker push "${ecr_image}:${IMAGE_TAG}"
    docker push "${ecr_image}:latest"

    echo "✓ Pushed ${ecr_image}:${IMAGE_TAG}"
}

# Main
cd "$PROJECT_ROOT"

case $SERVICE in
    backend)
        build_service "backend"
        ;;
    ai-engine)
        build_service "ai-engine"
        ;;
    frontend)
        build_service "frontend"
        ;;
    all)
        build_service "backend"
        build_service "ai-engine"
        build_service "frontend"
        ;;
    *)
        echo "Unknown service: $SERVICE"
        echo "Valid services: backend, ai-engine, frontend, all"
        exit 1
        ;;
esac

echo ""
echo "============================================"
echo "Build complete!"
echo "============================================"
