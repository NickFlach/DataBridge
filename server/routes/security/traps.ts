/**
 * Security Trap Routes
 * 
 * These routes handle various security traps including honeypot
 * login forms, canary token verification, and credential traps.
 */

import { Router } from 'express';
import { z } from 'zod';
import { SecurityMonitorService } from '../../securityMonitorService';
import { HoneypotService } from '../../honeypotService';

const router = Router();

// Schema for fake credentials
const credentialsSchema = z.object({
  username: z.string(),
  password: z.string(),
  rememberMe: z.boolean().optional(),
});

/**
 * Fake admin login endpoint that acts as a credential trap
 * This would be used for a honeypot admin login form
 */
router.post('/admin/login', async (req, res) => {
  try {
    const credentials = credentialsSchema.parse(req.body);
    
    // Log the attempted login to the fake admin panel
    console.warn(
      `🔍 CREDENTIAL TRAP: User attempted login with username: ${credentials.username} ` +
      `from IP: ${req.ip}`
    );
    
    // Record the attempt as a high-confidence security threat
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
      timestamp: new Date().toISOString(),
      threatType: 'CREDENTIAL_HARVESTING',
      confidence: 0.9,
      details: `Attempted login to honeypot admin panel with username: ${credentials.username}`,
      recommendations: [
        'Block this IP address',
        'Check for additional access attempts from this IP',
        'Monitor for dictionary attacks or credential stuffing'
      ],
      metadata: {
        username: credentials.username,
        passwordLength: credentials.password.length,
        source: 'admin-login-trap',
        headers: req.headers
      }
    });
    
    // Delay response to waste attacker's time
    setTimeout(() => {
      // Return a realistic looking error to keep the attacker engaged
      res.status(401).json({
        status: 'error',
        message: 'Invalid username or password. Please try again.',
        attempts_remaining: 4,
        lockout_threshold: 5
      });
    }, 3000);
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: 'Invalid request format'
    });
  }
});

/**
 * Fake API key verification endpoint that acts as a trap
 */
router.post('/api/verify-key', async (req, res) => {
  const { apiKey } = req.body;
  
  if (!apiKey) {
    return res.status(400).json({
      status: 'error',
      message: 'API key is required'
    });
  }
  
  // Record the attempt as an API key harvesting attempt
  await SecurityMonitorService.recordSecurityThreat({
    ipAddress: req.ip || 'unknown',
    userAgent: req.get('user-agent') || 'unknown',
    timestamp: new Date().toISOString(),
    threatType: 'API_KEY_HARVESTING',
    confidence: 0.85,
    details: `Attempted to verify API key through honeypot endpoint`,
    recommendations: [
      'Block this IP address',
      'Verify if the provided key matches any real API keys in your system',
      'If it matches, rotate those keys immediately'
    ],
    metadata: {
      apiKeyPattern: apiKey.substring(0, 10) + '...',
      apiKeyLength: apiKey.length,
      headers: req.headers
    }
  });
  
  // Delay response to waste attacker's time
  setTimeout(() => {
    res.status(401).json({
      status: 'error',
      message: 'Invalid API key. Please check your credentials and try again.'
    });
  }, 2000);
});

/**
 * Fake endpoint for verifying a canary token
 * This helps track if canary tokens are being probed
 */
router.get('/api/token/:token', (req, res) => {
  const { token } = req.params;
  
  // Process this as a canary token access
  HoneypotService.handleCanaryTokenAccess(
    token,
    'direct-token-verification',
    req
  );
  
  // Return a generic error
  res.status(404).json({
    status: 'error',
    message: 'Resource not found'
  });
});

export default router;
