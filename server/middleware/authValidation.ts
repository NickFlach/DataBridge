/**
 * Authentication Validation Middleware
 * 
 * This middleware provides more robust authentication validation
 * with hardcoded PIN verification and proper error handling.
 */

import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { SecurityMonitorService } from '../securityMonitorService';
import { FEATURES, isDevelopment } from '../utils/environment';

// Valid PIN constant - should be moved to environment variables in production
// This is temporary and would be moved to secure environment variables
export const VALID_PIN = process.env.VALID_PIN || '4323';

// Schema for validating access code
export const accessCodeSchema = z.object({
  accessCode: z.string().min(1, "Access code is required")
});

/**
 * Validates that the incoming access code matches the valid PIN
 */
export function validateAccessCode(accessCode: string): boolean {
  // Enhanced logging for debugging authentication issues
  if (FEATURES.AUTH_DEBUG) {
    console.log(`[AUTH DEBUG] Validating access code: '${accessCode}' against VALID_PIN: '${VALID_PIN}'`);
    console.log(`[AUTH DEBUG] Code type: ${typeof accessCode}, VALID_PIN type: ${typeof VALID_PIN}`);
    console.log(`[AUTH DEBUG] Lengths - Code: ${accessCode.length}, VALID_PIN: ${VALID_PIN.length}`);
    console.log(`[AUTH DEBUG] Trimmed comparison: '${accessCode.trim()}' === '${VALID_PIN.trim()}'`);
    
    // Check if we should do case-insensitive comparison
    if (accessCode.toLowerCase() === VALID_PIN.toLowerCase()) {
      console.log(`[AUTH DEBUG] Case-insensitive match but case-sensitive failed`);
    }
  }
  
  // Skip validation if feature flag is enabled (development only)
  if (FEATURES.SKIP_AUTH_VALIDATION) {
    console.log('⚠️ WARNING: Authentication validation is DISABLED - all access codes accepted');
    return true;
  }
  
  // For development, be more lenient with validation
  if (isDevelopment) {
    return accessCode === VALID_PIN || 
           accessCode.trim() === VALID_PIN.trim() || 
           accessCode.toLowerCase() === VALID_PIN.toLowerCase();
  }
  
  // For production, strict validation
  return accessCode === VALID_PIN;
}

/**
 * Records a failed login attempt for security monitoring
 */
export function recordFailedLoginAttempt(req: Request, accessCode: string): void {
  // Record security threat
  SecurityMonitorService.recordSecurityThreat({
    ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
    userAgent: req.headers['user-agent'] || 'unknown',
    timestamp: new Date().toISOString(),
    threatType: 'INVALID_ACCESS_CODE',
    confidence: 0.95,
    details: `Invalid access code attempt: ${accessCode.substring(0, 2)}****`,
    recommendations: ['Monitor for repeated invalid access attempts'],
    metadata: { accessCode: accessCode.substring(0, 2) + '****' }
  });
}

/**
 * Authentication middleware with enhanced PIN validation
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  // Check if user is authenticated
  if (!req.session || !req.session.userId) {
    console.log("Unauthorized: No session or userId found");
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  // Attach user to request
  const user = await storage.getUser(req.session.userId);
  if (!user) {
    console.log("Unauthorized: User not found for ID:", req.session.userId);
    return res.status(401).json({ message: "User not found" });
  }
  
  req.user = user;
  console.log("Authentication successful for user ID:", user.id);
  next();
};
