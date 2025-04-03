#!/bin/bash
# Run frontend tests

echo "Running frontend tests..."
npx vitest run --environment jsdom client/src
