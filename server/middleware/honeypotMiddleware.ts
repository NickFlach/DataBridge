/**
 * Honeypot Middleware
 * 
 * This middleware intercepts requests to honeypot endpoints and routes them
 * to the HoneypotService for handling. It also injects canary tokens into 
 * responses to detect data exfiltration and eavesdropping.
 */

import { Request, Response, NextFunction } from 'express';
import { HoneypotService } from '../honeypotService';

/**
 * Detect and handle requests to honeypot endpoints
 */
export const honeypotRequestHandler = (req: Request, res: Response, next: NextFunction) => {
  // Check if the requested path is a known honeypot
  if (HoneypotService.isHoneypot(req.path)) {
    // Let the honeypot service handle the request
    return HoneypotService.handleHoneypotRequest(req, res);
  }
  
  // Not a honeypot, continue with normal request processing
  next();
};

/**
 * Inject canary tokens into certain responses
 */
export const canaryTokenInjector = (req: Request, res: Response, next: NextFunction) => {
  // Only inject tokens for certain content types and authenticated requests
  if (!req.user || !req.headers.accept?.includes('text/html')) {
    return next();
  }
  
  // Store the original send method
  const originalSend = res.send;
  
  // Override the send method to inject canary tokens
  res.send = function(body?: any) {
    if (typeof body === 'string' && body.includes('</html>')) {
      // Create a new canary token
      const token = HoneypotService.createCanaryToken();
      
      // Inject a hidden element with the canary token
      const canaryElement = `<div style="display:none;" data-canary="${token}"></div>`;
      
      // Inject before the closing </body> tag
      body = body.replace('</body>', `${canaryElement}</body>`);
    }
    
    // Call the original send method
    return originalSend.call(this, body);
  };
  
  next();
};

/**
 * Check for canary tokens in request parameters
 */
export const canaryTokenDetector = (req: Request, res: Response, next: NextFunction) => {
  // Check URL parameters for canary tokens
  const params = { ...req.query, ...req.params };
  
  // Loop through all parameters looking for potential canary tokens
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string' && value.length > 20) {
      // Check if this might be a canary token
      HoneypotService.handleCanaryTokenAccess(
        value, 
        `URL parameter: ${key}`, 
        req
      );
    }
  }
  
  next();
};

/**
 * Bundle all honeypot-related middleware
 */
export const honeypotMiddleware = [
  honeypotRequestHandler,
  canaryTokenInjector,
  canaryTokenDetector
];

export default honeypotMiddleware;
