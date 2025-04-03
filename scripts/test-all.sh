#!/bin/bash
echo "Running backend tests..."
./scripts/test-backend.sh
echo ""
echo "Running frontend tests..."
./scripts/test-frontend.sh
