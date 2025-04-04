#!/bin/bash
# =======================================================================
# FUTURE SELF: Backend Test Execution Script
# =======================================================================
# This script executes all backend-focused tests to validate:
# 1. Authentication flows (login, session management, access control)
# 2. Data integrity (referential integrity, relationship validation)
# 
# CRITICAL DATABASE REQUIREMENTS:
# - These tests assume PostgreSQL 14+ with exact schema matching production
# - ZK Proof verifications are extremely memory intensive (min 2GB RAM needed)
# - The OPENAI_API_KEY environment variable is required for agent tests
#
# TROUBLESHOOTING TEST FAILURES:
# - Auth test failures usually indicate session configuration issues
# - Data integrity failures usually mean Drizzle schema is out of sync with DB
# - If tests pass locally but fail in CI, check PostgreSQL version compatibility
# =======================================================================

echo "Running backend auth tests..."
npx vitest run server/__tests__/auth.test.ts

echo "Running backend data integrity tests..."
npx vitest run server/__tests__/data-integrity.test.ts

# FUTURE SELF: Add agent service tests once implemented
# echo "Running agent framework tests..."
# npx vitest run server/agent/__tests__/
