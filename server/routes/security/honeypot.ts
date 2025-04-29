/**
 * Honeypot Activity API Routes
 * 
 * These routes provide access to honeypot and security trap activity data
 * for the security monitoring dashboard.
 */

import { Router } from 'express';
import { SecurityMonitorService } from '../../securityMonitorService';
import HoneypotService from '../../honeypotService';

const router = Router();

/**
 * Get honeypot activity data
 */
router.get('/honeypot-activity', async (req, res) => {
  try {
    // Get honeypot threats specifically
    const honeypotThreats = await SecurityMonitorService.getSecurityThreats({
      types: [
        'HONEYPOT_ACCESS',
        'ADMIN_PAGE_ACCESS',
        'CANARY_TOKEN_TRIGGERED', 
        'CREDENTIAL_HARVESTING',
        'API_KEY_HARVESTING'
      ],
      limit: 20
    });
    
    // Format for the client
    const formattedActivity = honeypotThreats.map((threat: any) => ({
      id: threat.id,
      timestamp: threat.timestamp,
      threatType: threat.threatType || 'HONEYPOT_ACCESS',
      path: threat.metadata?.path || '/',
      ipAddress: threat.ipAddress,
      userAgent: threat.userAgent,
      details: threat.patternAnalysis || 'Suspicious activity detected',
      confidence: threat.threatScore ? threat.threatScore / 100 : 0.75
    }));
    
    res.json({
      honeypotActivity: formattedActivity,
      activeTraps: HoneypotService.getActiveHoneypots().length
    });
  } catch (error: unknown) {
    console.error('Error fetching honeypot activity:', error);
    res.status(500).json({
      error: 'Failed to fetch honeypot activity',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
