/**
 * Environment Configuration Utility
 * 
 * This utility provides environment detection and configuration settings
 * to ensure consistent behavior between development and production.
 */

// Environment detection (default to development unless explicitly set)
export const isProduction = process.env.NODE_ENV === 'production';
export const isDevelopment = !isProduction;

// Feature flags that may differ between environments
export const FEATURES = {
  // In production, we should never use deterministic identities
  USE_DETERMINISTIC_ZK_IDENTITIES: isDevelopment,
  
  // In production, we require OpenAI API key - no fallback
  REQUIRE_OPENAI_API_KEY: isProduction,
  
  // In production, we strictly enforce nullifier uniqueness
  STRICT_NULLIFIER_UNIQUENESS: isProduction,
  
  // Cache settings
  RESPONSE_CACHE_TTL: isProduction ? 60 * 60 * 1000 : 30 * 60 * 1000, // 1 hour in prod, 30 min in dev
  
  // Logging levels
  VERBOSE_LOGGING: isDevelopment || process.env.DEBUG === 'true',
  
  // Authentication settings
  ALLOW_INSECURE_COOKIES: process.env.ALLOW_INSECURE_COOKIES === 'true' || isDevelopment,
  AUTH_SESSION_TIMEOUT: 48 * 60 * 60 * 1000, // 48 hours in all environments for consistency
  
  // Modified to be true in development by default to make testing easier
  SKIP_AUTH_VALIDATION: process.env.SKIP_AUTH_VALIDATION === 'true' || (isDevelopment && process.env.SKIP_AUTH_VALIDATION !== 'false'),
  
  // Enhanced debugging enabled in development by default
  AUTH_DEBUG: process.env.AUTH_DEBUG === 'true' || (isDevelopment && process.env.AUTH_DEBUG !== 'false')
};

// Production security settings
export const SECURITY = {
  // In production, we use longer, more complex challenges
  CHALLENGE_LENGTH: isProduction ? 32 : 16,
  
  // In production, we refresh API keys more frequently
  API_KEY_REFRESH_INTERVAL: isProduction ? 7 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000, // 7 days in prod, 30 in dev
  
  // In production, we use stricter verification thresholds
  VERIFICATION_THRESHOLD: isProduction ? 0.95 : 0.85
};

// API configuration
export const API = {
  // Rates and quotas can be adjusted per environment
  RATE_LIMIT: isProduction ? 100 : 1000, // Requests per hour
  
  // Timeouts
  REQUEST_TIMEOUT: isProduction ? 30000 : 60000 // 30 seconds in prod, 60 in dev
};

/**
 * Get environment-specific configuration for a service
 * @param service The service name
 * @returns Configuration object for the service
 */
export function getServiceConfig(service: string): Record<string, any> {
  switch (service) {
    case 'nigel':
      return {
        // In production, use more optimized prompts
        useCompressedPrompts: isProduction,
        fallbackEnabled: isDevelopment,
        // Different system prompts for dev vs prod
        systemPrompt: isProduction 
          ? process.env.NIGEL_SYSTEM_PROMPT_PROD 
          : process.env.NIGEL_SYSTEM_PROMPT_DEV
      };
      
    case 'zkEngagement':
      return {
        // In production, use more secure but slower circuits
        circuitComplexity: isProduction ? 'high' : 'medium',
        enforceLocationVerification: isProduction,
        enforceTimeVerification: isProduction
      };
      
    default:
      return {};
  }
}

/**
 * Log environment-specific diagnostic information
 * Helps with debugging environment differences
 */
export function logEnvironmentInfo(): void {
  if (isDevelopment) {
    console.log('=== RUNNING IN DEVELOPMENT MODE ===');
    console.log('Feature flags:', JSON.stringify(FEATURES, null, 2));
    console.log('Security settings:', JSON.stringify(SECURITY, null, 2));
    console.log('API settings:', JSON.stringify(API, null, 2));
  } else {
    // In production, be more careful about what we log
    console.log('=== RUNNING IN PRODUCTION MODE ===');
    console.log('Features:', Object.keys(FEATURES).filter(k => FEATURES[k as keyof typeof FEATURES]).join(', '));
  }
}