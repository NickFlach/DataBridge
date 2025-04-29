/**
 * Production Environment Test Suite
 * 
 * This script validates that the application correctly detects and configures
 * itself for production mode operation. It checks all environment-specific settings
 * and performs mock operations to ensure security constraints are enforced.
 * 
 * Run with: NODE_ENV=production tsx server/test-production.ts
 */

import { isProduction, FEATURES, SECURITY, API, getServiceConfig, logEnvironmentInfo } from './utils/environment';
import { Identity } from '@semaphore-protocol/identity';
import { MemStorage } from './storage';

// Mock class for testing purposes
class TestSuite {
  private testsPassed: number = 0;
  private testsFailed: number = 0;
  private testsSkipped: number = 0;
  
  async runTests() {
    console.log('\n======================================================');
    console.log('  PRODUCTION ENVIRONMENT VALIDATION TEST SUITE');
    console.log('======================================================\n');
    
    // Basic environment detection
    this.testEnvironmentDetection();
    
    // Feature flags
    this.testFeatureFlags();
    
    // Security settings
    this.testSecuritySettings();
    
    // API settings
    this.testApiSettings();
    
    // Service-specific configs
    this.testServiceConfigs();
    
    // Identity generation behavior
    await this.testIdentityGeneration();
    
    // Nullifier uniqueness enforcement
    this.testNullifierUniqueness();
    
    // Proof verification strictness
    this.testProofVerificationStrictness();
    
    // Session security
    this.testSessionSecurity();
    
    // Required environment variables check
    this.testRequiredEnvVars();
    
    // Print summary
    console.log('\n======================================================');
    console.log(`TEST SUMMARY: ${this.testsPassed} passed, ${this.testsFailed} failed, ${this.testsSkipped} skipped`);
    console.log('======================================================\n');
    
    return this.testsFailed === 0;
  }
  
  private testEnvironmentDetection() {
    console.log('\n=== Environment Detection ===');
    
    const expectedProduction = process.env.NODE_ENV === 'production';
    this.assert('Environment detection matches NODE_ENV', isProduction === expectedProduction);
    console.log(`Current environment: ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'}`);
    
    // Log environment information for reference
    logEnvironmentInfo();
  }
  
  private testFeatureFlags() {
    console.log('\n=== Feature Flags ===');
    
    // In production, deterministic identities should be disabled
    this.assert('Deterministic identities disabled in production', 
      isProduction ? !FEATURES.USE_DETERMINISTIC_ZK_IDENTITIES : true);
    
    // In production, API key requirement should be enforced
    this.assert('OpenAI API key required in production',
      isProduction ? FEATURES.REQUIRE_OPENAI_API_KEY : true);
    
    // In production, strict nullifier uniqueness should be enforced
    this.assert('Strict nullifier uniqueness enforced in production',
      isProduction ? FEATURES.STRICT_NULLIFIER_UNIQUENESS : true);
    
    // In production, verbose logging should be disabled
    this.assert('Verbose logging disabled in production',
      isProduction ? !FEATURES.VERBOSE_LOGGING : true);
    
    console.log(`Cache TTL: ${FEATURES.RESPONSE_CACHE_TTL}ms`);
  }
  
  private testSecuritySettings() {
    console.log('\n=== Security Settings ===');
    
    // In production, challenge length should be longer
    this.assert('Challenge length appropriate for environment',
      isProduction ? SECURITY.CHALLENGE_LENGTH >= 32 : SECURITY.CHALLENGE_LENGTH >= 16);
    
    // In production, API key refresh interval should be shorter
    this.assert('API key refresh interval appropriate for environment',
      isProduction ? SECURITY.API_KEY_REFRESH_INTERVAL <= 7 * 24 * 60 * 60 * 1000 : true);
    
    // In production, verification threshold should be higher
    this.assert('Verification threshold appropriate for environment',
      isProduction ? SECURITY.VERIFICATION_THRESHOLD >= 0.95 : SECURITY.VERIFICATION_THRESHOLD >= 0.85);
    
    console.log(`Challenge length: ${SECURITY.CHALLENGE_LENGTH} characters`);
    console.log(`API key refresh: ${SECURITY.API_KEY_REFRESH_INTERVAL / (24 * 60 * 60 * 1000)} days`);
    console.log(`Verification threshold: ${SECURITY.VERIFICATION_THRESHOLD}`);
  }
  
  private testApiSettings() {
    console.log('\n=== API Settings ===');
    
    // In production, rate limit should be stricter
    this.assert('Rate limit appropriate for environment',
      isProduction ? API.RATE_LIMIT <= 100 : API.RATE_LIMIT <= 1000);
    
    // In production, request timeout should be shorter
    this.assert('Request timeout appropriate for environment',
      isProduction ? API.REQUEST_TIMEOUT <= 30000 : API.REQUEST_TIMEOUT <= 60000);
    
    console.log(`Rate limit: ${API.RATE_LIMIT} requests per hour`);
    console.log(`Request timeout: ${API.REQUEST_TIMEOUT}ms`);
  }
  
  private testServiceConfigs() {
    console.log('\n=== Service-Specific Configurations ===');
    
    const nigelConfig = getServiceConfig('nigel');
    console.log('Nigel Agent config:', nigelConfig);
    this.assert('Nigel uses compressed prompts in production',
      isProduction ? nigelConfig.useCompressedPrompts : true);
    
    const zkEngagementConfig = getServiceConfig('zkEngagement');
    console.log('ZK Engagement config:', zkEngagementConfig);
    this.assert('ZK Engagement uses proper circuit complexity in production',
      isProduction ? zkEngagementConfig.circuitComplexity === 'high' : true);
  }
  
  private async testIdentityGeneration() {
    console.log('\n=== Identity Generation Behavior ===');
    
    // Create multiple identities and check if they're deterministic
    const identities: Identity[] = [];
    for (let i = 0; i < 3; i++) {
      identities.push(new Identity());
    }
    
    console.log('Sample identities generated:');
    identities.forEach((identity, i) => {
      console.log(`Identity ${i+1} commitment: ${identity.commitment.toString().substring(0, 20)}...`);
    });
    
    // In production, identities should never be deterministic
    const allDifferent = identities.every((id1, i) => 
      identities.every((id2, j) => i === j || id1.commitment.toString() !== id2.commitment.toString()));
    
    this.assert('Generated identities are non-deterministic',
      allDifferent);
  }
  
  private testNullifierUniqueness() {
    console.log('\n=== Nullifier Uniqueness Enforcement ===');
    
    // This is a mock test - in reality we would need to test with actual database
    // Create a mock storage instance to avoid modifying real data
    const mockStorage = new MemStorage();
    
    this.assert('Nullifier uniqueness enforced in production',
      isProduction ? FEATURES.STRICT_NULLIFIER_UNIQUENESS : true);
    
    console.log(`Nullifier uniqueness enforced: ${FEATURES.STRICT_NULLIFIER_UNIQUENESS}`);
  }
  
  private testProofVerificationStrictness() {
    console.log('\n=== Proof Verification Strictness ===');
    
    // This test would need actual proof generation and verification
    // which we can't do in this simple test script
    this.skip('Proof verification strictness check');
    
    console.log('Production verification requires:');
    console.log(`- Strict challenge verification: ${isProduction}`);
    console.log(`- Strict nullifier uniqueness: ${FEATURES.STRICT_NULLIFIER_UNIQUENESS}`);
  }
  
  private testSessionSecurity() {
    console.log('\n=== Session Security Configuration ===');
    
    // This is an informative test rather than a functional test
    console.log('In production, session cookies are configured with:');
    console.log(`- secure: ${isProduction}`);
    console.log(`- httpOnly: true`);
    console.log(`- sameSite: ${isProduction ? 'strict' : 'lax'}`);
    console.log(`- maxAge: ${isProduction ? '8 hours' : '24 hours'}`);
    
    this.skip('Session security check (informational only)');
  }
  
  private testRequiredEnvVars() {
    console.log('\n=== Required Environment Variables ===');
    
    const requiredVars = [
      'SESSION_SECRET',
      'DATABASE_URL',
      'OPENAI_API_KEY'
    ];
    
    if (isProduction) {
      const missingVars = requiredVars.filter(varName => !process.env[varName]);
      this.assert('All required environment variables present', missingVars.length === 0);
      
      if (missingVars.length > 0) {
        console.log(`Missing required variables: ${missingVars.join(', ')}`);
      } else {
        console.log('All required environment variables are present');
      }
    } else {
      this.skip('Required environment variables check (production only)');
    }
  }
  
  // Test utility methods
  private assert(name: string, condition: boolean) {
    if (condition) {
      console.log(`✅ PASS: ${name}`);
      this.testsPassed++;
    } else {
      console.log(`❌ FAIL: ${name}`);
      this.testsFailed++;
    }
  }
  
  private skip(name: string) {
    console.log(`⏩ SKIP: ${name}`);
    this.testsSkipped++;
  }
}

// Run the tests
const testSuite = new TestSuite();
testSuite.runTests().then(success => {
  if (!success) {
    console.error('\nTests failed. This environment may not be configured correctly for the selected mode.');
  } else {
    console.log('\nAll tests passed. Environment is correctly configured.');
  }
}).catch(error => {
  console.error('Error running tests:', error);
  process.exit(1);
});

// For backward compatibility, also log the original simple output
console.log(`\nLegacy environment testing output:\n`);
console.log(`isProduction: ${isProduction}`);

console.log(`\nIndividual settings checks:`);
console.log(`- Deterministic identities enabled: ${FEATURES.USE_DETERMINISTIC_ZK_IDENTITIES}`);
console.log(`- Strict nullifier uniqueness: ${FEATURES.STRICT_NULLIFIER_UNIQUENESS}`);
console.log(`- Verbose logging: ${FEATURES.VERBOSE_LOGGING}`);
console.log(`- Request timeout: ${API.REQUEST_TIMEOUT}ms`);