#!/bin/bash
set -e

echo "Starting BNF Helpdesk AI Engine..."

# Start the embedding worker in the background
echo "Starting embedding worker..."
python run_worker.py &
WORKER_PID=$!

# Give worker a moment to initialize
sleep 2

# Start the main API server
echo "Starting API server..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2
