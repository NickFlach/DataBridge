#!/bin/bash
# Run backend tests

echo "Running backend tests..."
npx vitest run server/__tests__/auth.test.ts
