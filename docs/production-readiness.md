# Production Readiness Guide

This document outlines the key differences between development and production environments in our application and explains how the system adapts its behavior accordingly. It serves as a comprehensive guide for deploying and maintaining the application in a production environment.

## Table of Contents

1. [Environment Detection](#environment-detection)
2. [Key Environment Differences](#key-environment-differences)
3. [Required Environment Variables](#required-environment-variables)
4. [Testing Production Mode](#testing-production-mode)
5. [Implementation Details](#implementation-details)
6. [Security Considerations](#security-considerations)
7. [Deployment Checklist](#deployment-checklist)
8. [Compatibility Notes](#compatibility-notes)
9. [Monitoring and Maintenance](#monitoring-and-maintenance)
10. [Best Practices](#best-practices)

## Environment Detection

The system detects the current environment using Node's `process.env.NODE_ENV` variable:
- Production mode is active when `NODE_ENV === 'production'`
- Development mode is active in all other cases

Configuration is managed in `server/utils/environment.ts`, which exports:
- `isProduction`: Boolean flag indicating if we're in production mode
- `FEATURES`: Feature flags that control environment-specific behaviors
- `SECURITY`: Security settings that vary by environment
- `API`: API-related settings such as timeouts and rate limits

## Required Environment Variables

The following environment variables are **required** in production:

| Variable | Description | Example |
|----------|-------------|--------|
| `SESSION_SECRET` | Secret key for session encryption | `acd54775afb11ecb7b80db1f49935620` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:password@hostname:port/database` |
| `OPENAI_API_KEY` | OpenAI API key for Nigel Agent | `sk-...` |

Optional but recommended environment variables:

| Variable | Description | Default |
|----------|-------------|--------|
| `LOG_LEVEL` | Controls logging verbosity | `error` in production, `info` in development |
| `NIGEL_SYSTEM_PROMPT_PROD` | Production system prompt for Nigel | *Built-in default* |
| `PORT` | Server port | `5000` |

## Key Environment Differences

### Zero-Knowledge Identity Management

In **Development mode**:
- Uses deterministic identities based on a fixed seed pattern
- These identities are predictable and consistent across server restarts
- Allows for easier testing as the same identity will always produce the same commitment

In **Production mode**:
- Generates cryptographically secure random identities
- Stores identity trapdoor and nullifier components securely
- Provides proper identity component persistence for long-term use

### Nullifier Uniqueness Enforcement

In **Development mode**:
- Relaxed nullifier uniqueness checks allow reusing proofs
- Existing proofs with the same nullifier are returned for testing convenience
- Warnings are logged but operation continues

In **Production mode**:
- Strict nullifier uniqueness enforcement prevents replay attacks
- Duplicate nullifiers are rejected with error messages
- Enhanced security against proof reuse and tampering

### Logging Verbosity

In **Development mode**:
- Detailed debug logs provide maximum transparency
- Component initialization steps are visible
- Group memberships and identity details are logged

In **Production mode**:
- Minimal logging reduces information exposure
- Only errors and critical warnings are recorded
- No sensitive identity details are logged

### API Security and Performance

In **Development mode**:
- Longer request timeouts allow for debugging
- Reduced rate limiting for easier testing
- Relaxed security thresholds

In **Production mode**:
- Optimized request timeouts for better resource management
- Stricter rate limiting to prevent abuse
- Enhanced security thresholds

## Testing Production Mode

To test production mode locally:

```bash
NODE_ENV=production npm run dev
```

For quick environment validation:

```bash
NODE_ENV=production tsx server/test-production.ts
```

## Implementation Details

### Identity Component Storage

In both environments, identity commitment public values are stored in the database, but:

- **Development**: Trapdoor and nullifier are regenerated deterministically
- **Production**: Trapdoor and nullifier are stored securely and retrieved as needed

The `zkIdentities` table includes fields for securely storing these components:
- `identityTrapdoor`: Secure storage for the private trapdoor component
- `identityNullifier`: Secure storage for the private nullifier component

### Database Schema Migration

When deploying to production for the first time, you'll need to migrate the database schema to include the new identity component fields. This can be done by:

1. Running `npm run db:push` to apply the schema changes
2. If upgrading an existing installation, you may need to regenerate identity components:

```typescript
// Regeneration utility script example
import { Identity } from "@semaphore-protocol/identity";
import { db } from "./server/db";
import { zkIdentities } from "./shared/schema";
import { eq } from "drizzle-orm";

async function regenerateIdentityComponents() {
  // Get all identities without components
  const identitiesNeedingUpdate = await db.select()
    .from(zkIdentities)
    .where(
      eq(zkIdentities.identityTrapdoor, null)
    );
  
  console.log(`Found ${identitiesNeedingUpdate.length} identities needing regeneration`);
  
  // Generate and store new components
  for (const identity of identitiesNeedingUpdate) {
    // Create a new secure identity
    const secureIdentity = new Identity();
    
    // Extract components based on available methods
    let trapdoorStr: string;
    let nullifierStr: string;
    
    try {
      // Try modern method access first
      if (typeof secureIdentity.getTrapdoor === 'function') {
        trapdoorStr = secureIdentity.getTrapdoor().toString();
        nullifierStr = secureIdentity.getNullifier().toString();
      } else {
        // Fall back to direct property access
        trapdoorStr = secureIdentity.trapdoor.toString();
        nullifierStr = secureIdentity.nullifier.toString();
      }
      
      // Update the database
      await db.update(zkIdentities)
        .set({
          identityTrapdoor: trapdoorStr,
          identityNullifier: nullifierStr,
          updatedAt: new Date()
        })
        .where(eq(zkIdentities.id, identity.id));
      
      console.log(`Updated identity ${identity.id} with new components`);
    } catch (error) {
      console.error(`Error regenerating identity ${identity.id}:`, error);
    }
  }
}
```

### Proof Verification Flow

The complete flow in `completeEngagementVerification()` handles different environments:

1. Generate a ZK proof using the proper identity (deterministic or secure)
2. Apply environment-specific nullifier uniqueness rules
3. Link the proof to an activity (field operation or development plan)
4. Verify the proof cryptographically and update its status

## Security Considerations

### Zero-Knowledge Proof Security

1. **Identity Management**
   - Production environments must **never** use deterministic identities
   - Identity components (trapdoor and nullifier) should be stored securely
   - Use database encryption for the identity component fields if possible

2. **Nullifier Uniqueness**
   - Always enforce strict nullifier uniqueness in production
   - Implement database-level uniqueness constraints as a second layer of protection
   - Monitor for nullifier reuse attempts as potential security incidents

3. **Challenge Verification**
   - Use cryptographically secure random challenges in production
   - Enforce challenge verification for all sensitive operations
   - Set short expiration times for challenges

### API Security

1. **Rate Limiting**
   - Implement IP-based and user-based rate limiting
   - Set stricter limits for authentication endpoints
   - Use exponential backoff for repeated failed attempts

2. **Session Management**
   - Use secure, HTTP-only cookies
   - Implement proper CSRF protection
   - Set appropriate cookie expiration times (shorter in production)

3. **Error Handling**
   - Never expose detailed error information in production
   - Log errors with different verbosity levels based on environment
   - Implement proper error boundaries

### Nigel Agent Security

1. **API Key Management**
   - Rotate API keys regularly
   - Use environment variables for API keys, never hardcode
   - Implement key validation on startup

2. **Prompt Security**
   - Use optimized, security-reviewed prompts in production
   - Implement strict input validation
   - Monitor for prompt injection attempts

## Deployment Checklist

### Pre-Deployment

- [ ] Set `NODE_ENV=production` in the deployment environment
- [ ] Configure all required environment variables
- [ ] Run the production test suite (`NODE_ENV=production tsx server/test-production.ts`)
- [ ] Ensure database schema is up-to-date (`npm run db:push`)
- [ ] Verify all security settings are properly configured
- [ ] Check that deterministic identities are disabled
- [ ] Verify strict nullifier uniqueness is enabled
- [ ] Ensure verbose logging is disabled

### Deployment Process

- [ ] Deploy database changes first, if any
- [ ] Deploy application code
- [ ] Verify environment detection is working correctly
- [ ] Run a security verification script
- [ ] Test a complete engagement verification flow
- [ ] Verify session security settings

### Post-Deployment

- [ ] Monitor application logs for unexpected errors
- [ ] Verify rate limiting is working as expected
- [ ] Check identity generation and storage
- [ ] Verify that Nigel Agent is functioning correctly
- [ ] Run a full system health check

## Monitoring and Maintenance

### Critical Metrics to Monitor

- **Error Rates**: Track authentication failures, proof verification failures, and nullifier reuse attempts
- **Response Times**: Monitor API endpoint performance, especially for proof generation and verification
- **Database Performance**: Watch query times for identity and proof retrieval operations
- **Memory Usage**: Monitor for memory leaks, especially in long-running processes

### Regular Maintenance Tasks

- **API Key Rotation**: Rotate external API keys according to the configured refresh interval
- **Database Backups**: Ensure regular backups of identity and proof data
- **Security Audits**: Periodically review security configurations and access logs
- **Dependency Updates**: Keep Semaphore protocol libraries and other dependencies up-to-date

## Compatibility Notes

The implementation handles different versions of the Semaphore protocol libraries:
- Some versions expose `getTrapdoor()` methods
- Others use direct property access via `identity.trapdoor`
- Fallback mechanisms ensure compatibility across versions

### Library Version Compatibility

This application has been tested with the following Semaphore protocol versions:

| Library | Tested Versions | Notes |
|---------|----------------|-------|
| @semaphore-protocol/identity | 3.x - 4.x | API differences handled with detection logic |
| @semaphore-protocol/group | 3.x - 4.x | Constructor differences handled with fallbacks |
| @semaphore-protocol/proof | 3.x - 4.x | Proof structure differences accommodated |

## Best Practices

1. **Environment Separation**
   - **Never** use development-mode features in production
   - Keep development and production databases separate
   - Use different API keys for development and production

2. **Security Testing**
   - **Always** run security tests in production mode before deployment
   - Test with real (not deterministic) identities
   - Verify nullifier uniqueness enforcement

3. **Configuration Management**
   - Regularly audit feature flags to ensure proper separation
   - Set up robust environment variable management in deployment pipelines
   - Document all environment-specific behaviors

4. **Monitoring**
   - Implement comprehensive logging for security-critical operations
   - Set up alerts for suspicious activities
   - Regularly review security logs