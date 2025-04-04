#!/bin/bash
# =======================================================================
# FUTURE SELF: Frontend Test Execution Script
# =======================================================================
# This script executes all frontend React component and integration tests
# 
# KEY TESTING CONSIDERATIONS:
# - All tests run in jsdom environment, not a real browser
# - WebSocket connections are mocked, see client/src/__mocks__/websocket.ts
# - Tests assume auth flows match the backend implementation exactly
#
# TROUBLESHOOTING COMMON ISSUES:
# - If components fail to render, check package versions and React dependencies
# - Authentication flow failures often mean AuthContext has been modified
# - WebSocket errors typically indicate protocol changes between FE and BE
# - For UI rendering tests failing, check if Shadcn components were updated
# =======================================================================

echo "Running frontend tests..."
npx vitest run --environment jsdom client/src

# FUTURE SELF: When UI tests are added, uncomment this:
# echo "Running UI component tests..."
# npx vitest run --environment jsdom client/src/components
