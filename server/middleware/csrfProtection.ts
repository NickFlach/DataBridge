/**
 * CSRF Protection Middleware
 * 
 * This middleware protects against Cross-Site Request Forgery (CSRF) attacks
 * by requiring a valid CSRF token for state-changing requests (POST, PUT, DELETE).
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

// CSRF token generation
export function generateCsrfToken(req: Request): string {
  if (!req.session) {
    throw new Error('Session middleware must be used for CSRF protection');
  }
  
  // Create a token if it doesn't exist
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  
  return req.session.csrfToken;
}

// CSRF protection middleware
export default function csrfProtectionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Skip CSRF check for GET, HEAD, OPTIONS requests as they should be safe
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  
  // Skip CSRF check for API endpoints that use other authentication mechanisms
  // like API keys or external OAuth services
  if (req.path.includes('/api/auth/login') || req.path.includes('/api/auth/external')) {
    return next();
  }
  
  // For state-changing methods (POST, PUT, DELETE, PATCH), require CSRF token
  const requestToken = (
    req.body._csrf ||
    req.headers['x-csrf-token'] ||
    req.headers['csrf-token'] ||
    req.query._csrf
  ) as string;
  
  // Compare with the token from the session
  const sessionToken = req.session?.csrfToken;
  
  if (!sessionToken || !requestToken || sessionToken !== requestToken) {
    console.warn(`🚨 CSRF attack attempt blocked: ${req.path} from IP ${req.ip}`);
    
    // Record security threat
    const securityMonitorService = req.app.get('securityMonitorService');
    if (securityMonitorService) {
      securityMonitorService.recordSecurityThreat({
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') || 'unknown',
        timestamp: new Date().toISOString(),
        threatType: 'CSRF_ATTEMPT',
        confidence: 0.80,
        details: `Missing or invalid CSRF token in request to ${req.path}`,
        recommendations: [
          'Monitor this IP for further suspicious activity',
          'Verify application is correctly implementing CSRF protection'
        ],
        metadata: {
          path: req.path,
          method: req.method,
          headers: req.headers
        }
      });
    }
    
    return res.status(403).json({
      error: 'Forbidden',
      message: 'CSRF token validation failed'
    });
  }
  
  next();
}