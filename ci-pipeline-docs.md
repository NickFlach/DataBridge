# CI/CD Pipeline Documentation for Project Management and Estimation & Sales

## Overview

This document outlines the CI/CD pipeline and integration patterns used for ensuring the Project Management and Estimation & Sales modules integrate seamlessly with existing functionality, including the Nigel Agent.

## Architecture

The application follows a modular structure with clear separation of concerns:

1. **Frontend**: React components and pages
2. **Backend**: Express API routes and database operations
3. **Shared**: Common types and schemas

## Integration Points

### Nigel Agent Integration

The Nigel Agent is a critical component of the application that needs to maintain functionality with our new modules. The integration points include:

1. **Data Access**: Nigel needs access to project management and estimation data
2. **Command Processing**: Nigel commands related to projects and estimations must work
3. **Context Awareness**: Nigel must understand the context of project management and estimation operations

### Zero-Knowledge Engagement Integration

Our Project Management and Estimation & Sales modules integrate with the existing zero-knowledge functionality:

1. **Field Operations**: Project tasks can be linked to field operations
2. **Privacy Controls**: Estimations respect the privacy settings defined by users
3. **Credential Verification**: Team members' credentials are verified using the same zero-knowledge proof system

## CI/CD Pipeline Tests

Our CI/CD pipeline includes the following tests to ensure integration:

1. **Functional Tests**: Verify that all features work as expected
2. **Integration Tests**: Ensure that new modules work with existing functionality
3. **Compatibility Tests**: Check that Nigel can work with project management and estimation data

### Test Structure

```typescript
// Project Management Integration Tests
describe('Project Management Integration Tests', () => {
  // Tests for portfolio dashboard
  // Tests for project list view
  // etc.
});

// Estimation & Sales Integration Tests
describe('Estimation & Sales Integration Tests', () => {
  // Tests for estimation dashboard
  // Tests for ERP Integration
  // etc.
});

// Nigel Agent Compatibility Tests
describe('Nigel Agent Compatibility Tests', () => {
  // Tests for Nigel accessing project data
  // Tests for Nigel accessing estimation data
});
```

## API Structure

### Project Management API

```
/api/project-management/projects - CRUD operations for projects
/api/project-management/wbs-items - CRUD operations for WBS items
/api/project-management/portfolios - CRUD operations for portfolios
```

### Estimation & Sales API

```
/api/estimation-sales/estimations - CRUD operations for estimations
/api/estimation-sales/erp-integrations - CRUD operations for ERP integrations
/api/estimation-sales/erp-sync-logs - Get ERP sync logs
```

## Authentication Flow

Both new modules use the existing authentication system. All routes are protected by the `isAuthenticated` middleware that:

1. Checks for an active session
2. Verifies the user exists in the database
3. Attaches the user to the request object

## Database Schema

The database schema was extended to include:

1. **Project Management tables**:
   - projects
   - wbs_items
   - portfolios
   - etc.

2. **Estimation & Sales tables**:
   - estimations
   - labor_estimates
   - material_items
   - etc.

## Best Practices

When making changes to the Project Management or Estimation & Sales modules:

1. Run the CI/CD pipeline tests to ensure compatibility
2. Verify that Nigel can still access and operate on the data
3. Check that the zero-knowledge engagement system still functions properly
4. Ensure that the UI remains responsive and accessible

## Troubleshooting

Common issues and their solutions:

1. **Nigel not seeing new data**: Ensure that the data schema is properly registered
2. **API endpoints returning 401**: Check that authentication middleware is properly applied
3. **Integration tests failing**: Verify that the mock fetch responses match the expected API format