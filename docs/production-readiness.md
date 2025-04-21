# Production Readiness Guide

This document outlines the key differences between development and production environments in our application and explains how the system adapts its behavior accordingly.

## Environment Detection

The system detects the current environment using Node's `process.env.NODE_ENV` variable:
- Production mode is active when `NODE_ENV === 'production'`
- Development mode is active in all other cases

Configuration is managed in `server/utils/environment.ts`, which exports:
- `isProduction`: Boolean flag indicating if we're in production mode
- `FEATURES`: Feature flags that control environment-specific behaviors
- `SECURITY`: Security settings that vary by environment
- `API`: API-related settings such as timeouts and rate limits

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

## Compatibility Notes

The implementation handles different versions of the Semaphore protocol libraries:
- Some versions expose `getTrapdoor()` methods
- Others use direct property access via `identity.trapdoor`
- Fallback mechanisms ensure compatibility across versions

## Best Practices

1. **Never** use development-mode features in production
2. **Always** run security tests in production mode before deployment
3. Regularly audit the feature flags to ensure proper separation
4. Set up robust environment variable management in deployment pipelines