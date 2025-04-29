/**
 * Honeypot Middleware
 *
 * This middleware detects access to honeypot trap paths and records these
 * access attempts as potential security threats.
 */

import { Request, Response, NextFunction } from 'express';
import HoneypotService from '../honeypotService';

/**
 * Honeypot middleware function
 *
 * @param req Express request object
 * @param res Express response object
 * @param next Next middleware function
 */
export default async function honeypotMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Skip if the request is for a static asset, WebSocket connection, or API routes
  // (except for the specific honeypot API traps)
  const path = req.path;
  const isStaticAsset = path.includes('.') && !path.endsWith('.env');
  
  // If this is a static asset, WebSocket connection, or the request method is OPTIONS (CORS preflight), skip honeypot check
  if (isStaticAsset || req.method === 'OPTIONS' || path === '/ws') {
    return next();
  }
  
  // Check if the requested path is a honeypot
  if (HoneypotService.isHoneypot(path)) {
    // Don't interrupt the flow for /admin since we'll serve a fake admin page
    if (path !== '/admin') {
      // Record the honeypot access
      await HoneypotService.recordAccess(req);
  
      // Handle POST requests to credential honeypots - these are likely login attempts
      if (req.method === 'POST' && path.includes('/api/security/traps/admin/login')) {
        await HoneypotService.processCredentials(req.body, req);
        
        // Return a fake error response that looks legitimate
        return res.status(401).json({
          status: 'error',
          message: 'Invalid username or password. Please try again.',
          errorCode: 'AUTH_INVALID_CREDENTIALS'
        });
      }
      
      // For other honeypot access, return a convincing-looking error
      if (path.includes('/api/')) {
        // For API endpoints, return JSON error
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Insufficient permissions or invalid API key.',
          errorCode: 'ACCESS_DENIED'
        });
      } else if (path.includes('.env') || path.includes('config.php')) {
        // For config file access attempts, return 404
        return res.status(404).send('Not Found');
      } else {
        // For other attempts, return a generic HTML error page
        return res.status(403).send(`
          <html>
            <head><title>403 Forbidden</title></head>
            <body>
              <h1>Forbidden</h1>
              <p>You don't have permission to access this resource.</p>
            </body>
          </html>
        `);
      }
    }
    // For /admin we'll let the request through to serve the honeypot page
  }
  
  // Continue with the request if not a honeypot path
  next();
}
