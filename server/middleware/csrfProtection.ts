import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { SecurityMonitorService } from '../securityMonitorService';

/**
 * CSRF Protection Middleware
 * 
 * Implements Cross-Site Request Forgery protection by:
 * 1. Generating a unique CSRF token per session
 * 2. Verifying the token on state-changing requests (POST, PUT, DELETE, PATCH)
 * 3. Providing a utility to generate tokens for use in forms/API requests
 */

const CSRF_TOKEN_HEADER = 'X-CSRF-Token';
const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
const METHODS_TO_PROTECT = ['POST', 'PUT', 'DELETE', 'PATCH'];

// List of paths that are exempt from CSRF protection (like API endpoints used by external services)
const EXEMPT_PATHS = [
  '/api/webhooks/',
  '/api/security/traps/', // Honeypot traps don't need CSRF protection
  '/ws', // WebSocket connections don't need CSRF protection
  '/@vite/',  // Vite development assets
  '/@fs/',     // Vite file system access
  '/@react-refresh', // React refresh runtime
  '/node_modules/' // Direct module access
];

/**
 * Generate a secure CSRF token for the provided request
 */
export function generateCsrfToken(req: Request): string {
  // Use existing token if it exists
  if (req.session?.csrfToken) {
    return req.session.csrfToken;
  }
  
  // Generate a new token
  const token = crypto.randomBytes(32).toString('hex');
  
  // Store in session
  if (req.session) {
    req.session.csrfToken = token;
  }
  
  return token;
}

/**
 * CSRF protection middleware
 */
export default function csrfProtectionMiddleware(req: Request, res: Response, next: NextFunction) {
  // Skip CSRF checks for non-state-changing methods
  if (!METHODS_TO_PROTECT.includes(req.method)) {
    return next();
  }
  
  // Skip CSRF checks for exempt paths
  if (EXEMPT_PATHS.some(path => req.path.startsWith(path))) {
    return next();
  }
  
  // Skip if no session (though this shouldn't happen with authenticated requests)
  if (!req.session) {
    return next();
  }
  
  // Get the expected token from session
  const expectedToken = req.session.csrfToken;
  
  // If no token is in the session yet, this might be the first request
  // Generate one for future use and continue
  if (!expectedToken) {
    generateCsrfToken(req);
    return next();
  }
  
  // Get token from request (header, body, or query)
  const actualToken = 
    req.headers[CSRF_TOKEN_HEADER.toLowerCase()] as string ||
    req.body?._csrf ||
    req.query?._csrf as string;
  
  // Validate token
  if (!actualToken || actualToken !== expectedToken) {
    console.warn(`\ud83d\uded1 CSRF ATTACK DETECTED: ${req.path}`);
    console.warn(`IP: ${req.ip || req.socket.remoteAddress || 'unknown'}`);
    
    // Record security threat
    SecurityMonitorService.recordSecurityThreat({
      ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
      timestamp: new Date().toISOString(),
      threatType: 'CSRF_ATTACK_ATTEMPT',
      confidence: 0.85,
      details: `Attempted CSRF attack on endpoint: ${req.method} ${req.path}`,
      recommendations: [
        'Verify this request was not initiated by a malicious site',
        'Check for other suspicious activities from this IP'
      ],
      metadata: {
        path: req.path,
        method: req.method,
        expectedToken: expectedToken ? 'present (hidden)' : 'missing',
        actualToken: actualToken ? 'present but invalid' : 'missing'
      }
    });
    
    // Return a 403 Forbidden response
    return res.status(403).json({
      error: 'Forbidden',
      message: 'CSRF token validation failed'
    });
  }
  
  // Set the CSRF token in a cookie for JavaScript clients
  res.cookie(CSRF_COOKIE_NAME, expectedToken, {
    httpOnly: false,  // Needs to be accessible by JavaScript
    secure: process.env.NODE_ENV === 'production', // Secure in production
    sameSite: 'lax'  // Reasonable protection while allowing some cross-site GET requests
  });
  
  next();
}
