/**
 * Test file to check production environment settings
 * 
 * Run with: NODE_ENV=production tsx server/test-production.ts
 */

import { isProduction, FEATURES, SECURITY, API, logEnvironmentInfo } from './utils/environment';

console.log(`\nEnvironment testing:\n`);
console.log(`isProduction: ${isProduction}`);

console.log(`\n=== ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'} MODE SETTINGS ===\n`);

// Log all details using the utility function
logEnvironmentInfo();

console.log(`\nIndividual settings checks:`);
console.log(`- Deterministic identities enabled: ${FEATURES.USE_DETERMINISTIC_ZK_IDENTITIES}`);
console.log(`- Strict nullifier uniqueness: ${FEATURES.STRICT_NULLIFIER_UNIQUENESS}`);
console.log(`- Verbose logging: ${FEATURES.VERBOSE_LOGGING}`);
console.log(`- Request timeout: ${API.REQUEST_TIMEOUT}ms`);