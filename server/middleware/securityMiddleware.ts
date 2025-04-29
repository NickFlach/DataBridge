/**
 * Security Middleware
 * 
 * This middleware tracks API requests and analyzes patterns for security monitoring
 */

import { Request, Response, NextFunction } from 'express';
import { SecurityMonitorService } from '../securityMonitorService';

/**
 * Track API requests for pattern analysis
 */
export const trackApiRequest = (req: Request, res: Response, next: NextFunction) => {
  // Capture the start time to measure response time
  const startTime = Date.now();

  // Store original end method to intercept it
  const originalEnd = res.end;

  // Override end method to capture response data
  res.end = function (this: Response, chunk?: any, encoding?: BufferEncoding, callback?: () => void): Response {
    // Calculate response time
    const responseTime = Date.now() - startTime;

    // Track the request for security analysis
    SecurityMonitorService.trackApiRequest({
      method: req.method,
      path: req.path,
      timestamp: Date.now(),
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent'),
      userId: req.user?.id,
      responseStatus: res.statusCode,
      responseTime: responseTime
    });

    // Execute original end method with the correct signature
    return originalEnd.call(this, chunk, encoding, callback);
  };

  next();
};

/**
 * Check for suspicious requests and analyze patterns
 */
export const analyzeRequestPatterns = async (req: Request, res: Response, next: NextFunction) => {
  // Skip analysis for authenticated requests from trusted users
  if (req.user && req.user.role === 'Administrator') {
    return next();
  }

  // Analyze for network behavior anomalies
  const networkThreat = await SecurityMonitorService.analyzeNetworkBehavior(req.ip || 'unknown');
  
  // If a high-confidence threat is detected
  if (networkThreat && networkThreat.confidence > 0.8) {
    // Log the threat
    console.warn(`🚨 SECURITY ALERT: ${networkThreat.threatType} detected from ${req.ip}`);
    console.warn(`Details: ${networkThreat.details}`);
    
    // Record the threat
    await SecurityMonitorService.recordSecurityThreat({
      ...networkThreat,
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent'),
      headers: req.headers
    });
    
    // For very high risk threats, we might want to block the request
    if (networkThreat.confidence > 0.9) {
      return res.status(429).json({
        error: 'Too many requests',
        message: 'Rate limit exceeded'
      });
    }
  }
  
  next();
};

/**
 * Detect data exfiltration attempts by monitoring response sizes and patterns
 */
export const monitorDataExfiltration = (req: Request, res: Response, next: NextFunction) => {
  // Store original send method to intercept it
  const originalSend = res.send;

  // Override send method to analyze response data
  res.send = function (this: Response, body?: any) {
    // Check if response seems to contain large amounts of data
    if (body && typeof body === 'string' && body.length > 50000) {
      // Large response to unauthenticated user might be suspicious
      if (!req.user) {
        console.warn(`⚠️ Large data response (${body.length} bytes) to unauthenticated user from ${req.ip}`);
        // Here we could implement additional checks or alerts
      }
    }

    // Execute original send method
    return originalSend.call(this, body);
  };

  next();
};

/**
 * Security middleware collection
 */
export const securityMiddleware = [
  trackApiRequest,
  analyzeRequestPatterns,
  monitorDataExfiltration
];

export default securityMiddleware;
