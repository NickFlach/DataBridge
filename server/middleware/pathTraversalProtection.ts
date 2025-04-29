import { Request, Response, NextFunction } from 'express';
import { SecurityMonitorService } from '../securityMonitorService';
import path from 'path';

/**
 * Path Traversal Protection Middleware
 * 
 * Prevents path traversal attacks by detecting and blocking suspicious path patterns
 * such as '../', '..\', and encoded variants that attempt to access files outside
 * the intended directory structure.
 */
export default function pathTraversalProtectionMiddleware(req: Request, res: Response, next: NextFunction) {
  // Skip for WebSocket connections and Vite development assets
  if (req.path === '/ws' || 
      req.path.includes('/@vite/') || 
      req.path.includes('/@fs/') || 
      req.path.includes('/@react-refresh') || 
      req.path.includes('/node_modules/')) {
    return next();
  }

  const url = req.originalUrl || req.url;
  
  // List of suspicious patterns that could indicate path traversal attempts
  const suspiciousPatterns = [
    '../', '..\\', '/..',  // Basic directory traversal
    '%2e%2e%2f', '%2e%2e/', '%2e%2e%5c',  // URL encoded variants
    '%252e%252e%252f', '%252e%252e/', '%252e%252e%255c',  // Double-encoded variants
    '..%2f', '..%5c', '..%255c',  // Mixed encoding variants
    'etc/passwd', 'etc/shadow', 'windows/win.ini', 'system32'  // Common sensitive files
  ];
  
  // Check for suspicious patterns in the URL
  const containsSuspiciousPattern = suspiciousPatterns.some(pattern => 
    url.toLowerCase().includes(pattern.toLowerCase())
  );
  
  if (containsSuspiciousPattern) {
    console.warn(`🛑 PATH TRAVERSAL ATTEMPT BLOCKED: ${url}`);
    console.warn(`IP: ${req.ip || req.socket.remoteAddress || 'unknown'}`);
    
    // Record security threat
    SecurityMonitorService.recordSecurityThreat({
      ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
      timestamp: new Date().toISOString(),
      threatType: 'PATH_TRAVERSAL_ATTEMPT',
      confidence: 0.9,
      details: `Attempted path traversal via URL: ${url}`,
      recommendations: [
        'Check for additional requests from this IP',
        'Verify this is not part of a broader attack pattern'
      ],
      metadata: {
        url: url,
        method: req.method,
        headers: req.headers
      }
    });
    
    // Return a 403 Forbidden response
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid request path'
    });
  }
  
  // Normalize file paths in parameters to prevent path traversal
  if (req.params) {
    Object.keys(req.params).forEach(key => {
      if (typeof req.params[key] === 'string' && req.params[key].includes('/')) {
        // Normalize and prevent access to parent directories
        const normalizedPath = path.normalize(req.params[key]).replace(/^\.\.\//, '');
        req.params[key] = normalizedPath;
      }
    });
  }
  
  next();
}
