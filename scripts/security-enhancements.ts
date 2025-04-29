/**
 * Security Enhancements Implementation Plan
 * 
 * This script implements security improvements based on identified vulnerabilities
 * from our attack simulation. It addresses:
 * 1. Brute Force Protection
 * 2. Path Traversal Protection
 * 3. CSRF Protection
 */

import { db, pool } from '../server/db';
import { sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';

/**
 * Enhances security against brute force attacks by implementing rate limiting
 * and account lockouts
 */
async function implementBruteForceProtection() {
  console.log('\n🔐 Implementing Brute Force Protection...');
  
  // Add failed_attempts and locked_until columns to users table
  try {
    // Check if the columns already exist
    const columnsExist = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND column_name IN ('failed_attempts', 'locked_until');
    `);
    
    if (columnsExist.rows?.length !== 2) {
      await db.execute(sql`
        ALTER TABLE users 
        ADD COLUMN IF NOT EXISTS failed_attempts INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP WITH TIME ZONE;
      `);
      console.log('✅ Added failed_attempts and locked_until columns to users table');
    } else {
      console.log('ℹ️ Failed attempts and lockout columns already exist');
    }
    
    // Create a rate limiting table to track login attempts by IP
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS rate_limits (
        id SERIAL PRIMARY KEY,
        ip_address TEXT NOT NULL,
        endpoint TEXT NOT NULL,
        attempts INTEGER DEFAULT 1,
        last_attempt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        blocked_until TIMESTAMP WITH TIME ZONE,
        UNIQUE(ip_address, endpoint)
      );
    `);
    console.log('✅ Created rate_limits table for tracking login attempts by IP');
    
    console.log('✅ Brute force protection schema updates complete');
  } catch (error) {
    console.error('Error implementing brute force protection:', error);
    throw error;
  }
}

/**
 * Creates a middleware implementation to prevent path traversal attacks
 */
async function implementPathTraversalProtection() {
  console.log('\n🛡️ Implementing Path Traversal Protection...');
  
  const pathValidationMiddleware = `/**
 * Path Traversal Protection Middleware
 * 
 * This middleware prevents path traversal attacks by sanitizing URL paths
 * and blocking potentially malicious requests.
 */

import { Request, Response, NextFunction } from 'express';
import path from 'path';

export default function pathTraversalProtectionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const requestPath = decodeURIComponent(req.path);
  
  // Check for path traversal patterns
  const hasTraversalPattern = (
    requestPath.includes('../') ||
    requestPath.includes('..\\\\') ||
    requestPath.includes('..%2f') ||
    requestPath.includes('..%5c') ||
    requestPath.includes('..%255c') ||
    // Check for encoded variants
    requestPath.toLowerCase().includes('%252e%252e%252f') ||
    requestPath.toLowerCase().includes('%c0%ae%c0%ae%c0%af') ||
    // Check for null byte attacks
    requestPath.includes('\\0') ||
    requestPath.includes('%00')
  );
  
  if (hasTraversalPattern) {
    console.warn(\`🚨 Path traversal attempt blocked: \${requestPath} from IP \${req.ip}\`);
    
    // Record security threat
    const securityMonitorService = req.app.get('securityMonitorService');
    if (securityMonitorService) {
      securityMonitorService.recordSecurityThreat({
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') || 'unknown',
        timestamp: new Date().toISOString(),
        threatType: 'PATH_TRAVERSAL_ATTEMPT',
        confidence: 0.85,
        details: \`Path traversal pattern detected in URL: \${requestPath}\`,
        recommendations: [
          'Monitor this IP for further suspicious activity',
          'Check for additional injection attempts from this source'
        ],
        metadata: {
          path: requestPath,
          method: req.method,
          query: req.query,
          headers: req.headers
        }
      });
    }
    
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid request path'
    });
  }
  
  // For file operations, normalize and validate the path
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    try {
      // Get the requested file path relative to the server root
      const normalizedPath = path.normalize(requestPath);
      
      // Check if the normalized path is trying to access parent directories
      if (normalizedPath.includes('..')) {
        console.warn(\`🚨 Path traversal attempt (normalized) blocked: \${normalizedPath} from IP \${req.ip}\`);
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Invalid request path'
        });
      }
    } catch (error) {
      console.error('Error normalizing path:', error);
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid request path'
      });
    }
  }
  
  next();
}`;

  try {
    // Create the middleware file
    fs.writeFileSync(
      path.join(process.cwd(), 'server/middleware/pathTraversalProtection.ts'),
      pathValidationMiddleware
    );
    console.log('✅ Created pathTraversalProtection.ts middleware');
    
    console.log('✅ Path traversal protection implementation complete');
  } catch (error) {
    console.error('Error implementing path traversal protection:', error);
    throw error;
  }
}

/**
 * Implements CSRF protection for the application
 */
async function implementCsrfProtection() {
  console.log('\n🔄 Implementing CSRF Protection...');
  
  const csrfMiddleware = `/**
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
    console.warn(\`🚨 CSRF attack attempt blocked: \${req.path} from IP \${req.ip}\`);
    
    // Record security threat
    const securityMonitorService = req.app.get('securityMonitorService');
    if (securityMonitorService) {
      securityMonitorService.recordSecurityThreat({
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') || 'unknown',
        timestamp: new Date().toISOString(),
        threatType: 'CSRF_ATTEMPT',
        confidence: 0.80,
        details: \`Missing or invalid CSRF token in request to \${req.path}\`,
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
}`;

  try {
    // Create the CSRF middleware file
    fs.writeFileSync(
      path.join(process.cwd(), 'server/middleware/csrfProtection.ts'),
      csrfMiddleware
    );
    console.log('✅ Created csrfProtection.ts middleware');
    
    console.log('✅ CSRF protection implementation complete');
  } catch (error) {
    console.error('Error implementing CSRF protection:', error);
    throw error;
  }
}

/**
 * Main function to implement all security enhancements
 */
async function implementSecurityEnhancements() {
  console.log('🔒 SECURITY ENHANCEMENT IMPLEMENTATION');
  console.log('====================================');
  
  try {
    await implementBruteForceProtection();
    await implementPathTraversalProtection();
    await implementCsrfProtection();
    
    console.log('\n====================================');
    console.log('✅ All security enhancements implemented successfully');
    console.log('\nTo complete the implementation, you need to:');
    console.log('1. Add the pathTraversalProtection middleware in server/routes.ts before any other middleware');
    console.log('2. Add the csrfProtection middleware in server/routes.ts after session middleware');
    console.log('3. Update the login handler to implement brute force protection with the new columns');
    console.log('4. Include CSRF tokens in all forms and AJAX requests in the frontend');
  } catch (error) {
    console.error('\n❌ Error implementing security enhancements:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the implementation
implementSecurityEnhancements().then(() => {
  console.log('Implementation script completed.');
  process.exit(0);
}).catch(error => {
  console.error('Implementation script failed:', error);
  process.exit(1);
});
