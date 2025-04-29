/**
 * Security Trap Routes
 *
 * These routes create API endpoints that act as security traps (honeypots)
 * to detect attackers and malicious activity.
 */

import { Router } from 'express';
import HoneypotService from '../../honeypotService';

const router = Router();

/**
 * Mock admin login endpoint that captures authentication attempts
 */
router.post('/admin/login', async (req, res) => {
  const credentials = req.body;
  
  // Process the credentials to track the attack attempt
  await HoneypotService.processCredentials(credentials, req);
  
  // Always return an error response to keep the attacker engaged
  return res.status(401).json({
    status: 'error',
    message: 'Invalid username or password. Please try again.',
    errorCode: 'AUTH_INVALID_CREDENTIALS'
  });
});

/**
 * Mock debug endpoint that looks like it would expose sensitive information
 */
router.get('/debug', async (req, res) => {
  // Record the access attempt
  await HoneypotService.recordAccess(req);
  
  // Return a fake authorization error
  return res.status(401).json({
    status: 'error',
    message: 'API key required for debug access',
    errorCode: 'API_KEY_REQUIRED'
  });
});

/**
 * Mock internal users endpoint that looks like it would expose user data
 */
router.get('/internal/users', async (req, res) => {
  // Record the access attempt
  await HoneypotService.recordAccess(req);
  
  // Return a fake authorization error
  return res.status(403).json({
    status: 'error',
    message: 'Internal API access restricted',
    errorCode: 'ACCESS_DENIED'
  });
});

/**
 * Mock API that accepts an API key and would return sensitive information
 */
router.post('/debug/auth', async (req, res) => {
  const { apiKey } = req.body;
  
  // Record the access attempt with the provided API key
  await HoneypotService.recordAccess({
    ...req,
    body: { apiKey: apiKey || 'none' }
  });
  
  // Return a fake invalid key error
  return res.status(403).json({
    status: 'error',
    message: 'Invalid API key',
    errorCode: 'INVALID_API_KEY'
  });
});

export default router;
