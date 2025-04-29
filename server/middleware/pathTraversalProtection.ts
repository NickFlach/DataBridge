/**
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
    requestPath.includes('..\\') ||
    requestPath.includes('..%2f') ||
    requestPath.includes('..%5c') ||
    requestPath.includes('..%255c') ||
    // Check for encoded variants
    requestPath.toLowerCase().includes('%252e%252e%252f') ||
    requestPath.toLowerCase().includes('%c0%ae%c0%ae%c0%af') ||
    // Check for null byte attacks
    requestPath.includes('\0') ||
    requestPath.includes('%00')
  );
  
  if (hasTraversalPattern) {
    console.warn(`🚨 Path traversal attempt blocked: ${requestPath} from IP ${req.ip}`);
    
    // Record security threat
    const securityMonitorService = req.app.get('securityMonitorService');
    if (securityMonitorService) {
      securityMonitorService.recordSecurityThreat({
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') || 'unknown',
        timestamp: new Date().toISOString(),
        threatType: 'PATH_TRAVERSAL_ATTEMPT',
        confidence: 0.85,
        details: `Path traversal pattern detected in URL: ${requestPath}`,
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
        console.warn(`🚨 Path traversal attempt (normalized) blocked: ${normalizedPath} from IP ${req.ip}`);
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
}