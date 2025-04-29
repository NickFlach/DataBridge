/**
 * Security Middleware
 *
 * This middleware tracks API requests and monitors for suspicious activity patterns
 * that might indicate potential attacks or security concerns.
 */

import { Request, Response, NextFunction } from 'express';
import { SecurityMonitorService } from '../securityMonitorService';

/**
 * Security middleware that tracks API requests for pattern analysis
 * and monitors for suspicious activity
 */
export function securityMiddleware(req: Request, res: Response, next: NextFunction) {
  // Skip WebSocket connections
  if (req.path === '/ws') {
    return next();
  }
  
  const startTime = Date.now();
  const path = req.path;
  const method = req.method;
  const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
  const userAgent = req.get('user-agent') || 'unknown';
  const userId = req.session?.userId;
  
  // Add response event listener to capture status code and response time
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const responseStatus = res.statusCode;
    
    // Track this request for pattern analysis
    SecurityMonitorService.trackApiRequest({
      method,
      path,
      timestamp: startTime,
      ipAddress,
      userAgent,
      userId,
      responseStatus,
      responseTime
    });
    
    // Check for suspicious patterns for this IP address
    // This is done asynchronously so it doesn't block the response
    if (responseStatus >= 400) {
      SecurityMonitorService.analyzeNetworkBehavior(ipAddress)
        .then(threat => {
          if (threat) {
            console.warn(
              `Security alert: ${threat.threatType} detected from ${ipAddress}, ` +
              `confidence: ${threat.confidence}, details: ${threat.details}`
            );
            
            // Record the threat in the database for tracking
            SecurityMonitorService.recordSecurityThreat({
              threatType: threat.threatType,
              confidence: threat.confidence,
              details: threat.details,
              ipAddress,
              userAgent,
              timestamp: new Date().toISOString(),
              accessCode: 'API-THREAT',
              metadata: {
                path,
                method,
                responseStatus,
                responseTime,
                ...threat.metadata
              }
            });
          }
        })
        .catch(error => {
          console.error('Error analyzing network behavior:', error);
        });
    }
  });
  
  // Check for potential data exfiltration patterns
  // This could be enhanced with specific checks based on the application
  if (method === 'GET' && path.includes('/api/') && path.includes('download')) {
    console.log(`Monitoring potential data download from ${ipAddress}: ${path}`);
  }
  
  // Continue to the next middleware
  next();
}
