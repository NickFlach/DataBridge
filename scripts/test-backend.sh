#!/bin/bash
# Run backend tests

echo "Running backend auth tests..."
npx vitest run server/__tests__/auth.test.ts

echo "Running backend data integrity tests..."
npx vitest run server/__tests__/data-integrity.test.ts
