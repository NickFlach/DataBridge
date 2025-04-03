# CI Pipeline Steps

The CI Pipeline will:

1. Run on pushes to `main` branch, pull requests to `main`, and manual triggers
2. Setup PostgreSQL container for database tests
3. Configure proper Node.js version
4. Install dependencies 
5. Run type checking with TypeScript
6. Setup test environment variables
7. Prepare the test database
8. Run backend tests
9. Run frontend tests
