# CI Pipeline Documentation

<!-- 
FUTURE SELF: CRITICAL CI/CD PIPELINE INFORMATION
==============================================
This document contains the authoritative specification for our CI/CD pipeline.

IMPORTANT NOTES:
1. The database tests REQUIRE a PostgreSQL instance with exact schema match
2. Authentication tests will FAIL if access codes are modified without updating tests
3. The pipeline automatically runs on pull requests - NEVER disable this!
4. OPENAI_API_KEY must be set in GitHub Secrets for full test coverage
5. Tests SHOULD fail if any agent functionality regresses

KEY TROUBLESHOOTING INFO:
- Test failures in auth usually mean session configuration changed
- Data integrity failures typically indicate schema/migration issues
- If 'npm run db:push' isn't run first, ALL tests will fail

THIS IS A CRITICAL SECURITY BOUNDARY - DO NOT BYPASS OR DISABLE TESTS!
==============================================
-->

This document outlines the steps executed in our Continuous Integration (CI) pipeline.

## CI Pipeline Overview

Our CI pipeline executes the following steps to ensure code quality and verify that all features work as expected:

1. **Environment Setup**
   - Checkout repository code
   - Set up Node.js environment
   - Configure PostgreSQL test database
   - Install dependencies

2. **Static Code Analysis**
   - Type checking using TypeScript compiler
   - Lint checks (when configured)

3. **Database Preparation**
   - Set up test database schema
   - Run schema migrations

4. **Backend Tests**
   - Authentication tests
   - Data integrity tests
     - Team member reference validation
     - Development plan reference validation
     - Field operation reference validation
     - Data constraint validation

5. **Frontend Tests**
   - Component tests
   - Context API tests
   - User authentication flow tests

## Test Coverage Areas

### Backend Tests

The backend tests validate:

- **Authentication Flow**: Tests user login, access token validation, and protected routes
- **Data Integrity**:
  - Team Members ↔ Users: Validates that all team members reference valid users
  - Development Plans ↔ Team Members: Validates that all development plans reference valid team members
  - Field Operations ↔ Team Members: Validates that all field operations are assigned to valid team members
  - Data Constraints: Validates value constraints (status values, date ranges, priority values, etc.)

### Frontend Tests

The frontend tests validate:

- **Authentication UI**: Tests the login form, authentication redirect logic
- **WebSocket Communication**: Tests connection management, message handling
- **Team Management UI**: Tests team member CRUD operations
- **Component Rendering**: Tests that UI components render correctly with different props

## Running Tests Locally

To run tests locally, use the following scripts:

```bash
# Run all tests
bash ./scripts/test-all.sh

# Run only backend tests
bash ./scripts/test-backend.sh

# Run only frontend tests
bash ./scripts/test-frontend.sh
```

## Pipeline Failure Response

If the pipeline fails, follow these steps:

1. Check the CI logs to identify which test(s) failed
2. Run the failed tests locally to reproduce the issue
3. Fix the identified issues
4. Run the tests again locally to verify your fix
5. Push the changes to trigger a new CI run

## Adding New Tests

When adding new features, include appropriate tests:

1. **For backend features**:
   - Add tests to `server/__tests__/` directory
   - Update data integrity tests if new relationships are introduced
   
2. **For frontend features**:
   - Add component tests to `client/src/__tests__/` directory
   - Mock any API calls or WebSocket communication

3. Update test scripts if needed to include new test files
