#!/bin/bash
# Run all tests

echo "Running backend tests..."
./scripts/test-backend.sh

echo "Running frontend tests..."
./scripts/test-frontend.sh
