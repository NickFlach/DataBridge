/**
 * Honeypot Service
 * 
 * This service manages honeypots and security traps to detect and analyze
 * sophisticated attacks. It creates fake endpoints and resources that
 * legitimate users would never access, allowing us to identify attackers.
 */

import { Request, Response } from 'express';
import { SecurityMonitorService } from './securityMonitorService';

export interface HoneypotOptions {
  delayResponse?: boolean;
  logActivity?: boolean;
  alertOnAccess?: boolean;
  threatScore?: number;
}

export class HoneypotService {
  private static activePots: Map<string, HoneypotOptions> = new Map();
  private static canaryTokens: Map<string, { path: string, created: number }> = new Map();
  
  /**
   * Initialize honeypot endpoints
   */
  static initialize() {
    // Setup common honeypot endpoints that attackers frequently target
    this.setupHoneypot('/admin', { threatScore: 85, alertOnAccess: true });
    this.setupHoneypot('/wp-admin', { threatScore: 75, alertOnAccess: true });
    this.setupHoneypot('/phpmyadmin', { threatScore: 80, alertOnAccess: true });
    this.setupHoneypot('/.env', { threatScore: 90, alertOnAccess: true });
    this.setupHoneypot('/config.php', { threatScore: 85, alertOnAccess: true });
    this.setupHoneypot('/api/debug', { threatScore: 75, alertOnAccess: true });
    this.setupHoneypot('/api/internal/users', { threatScore: 95, alertOnAccess: true });
    
    console.log(`Honeypot system initialized with ${this.activePots.size} traps`);
    return this;
  }
  
  /**
   * Setup a honeypot endpoint with options
   */
  static setupHoneypot(path: string, options: HoneypotOptions = {}) {
    const defaultOptions: HoneypotOptions = {
      delayResponse: true,
      logActivity: true,
      alertOnAccess: false,
      threatScore: 50
    };
    
    this.activePots.set(path, { ...defaultOptions, ...options });
    console.log(`Honeypot trap set for path: ${path}`);
  }
  
  /**
   * Handle requests to honeypot endpoints
   */
  static handleHoneypotRequest(req: Request, res: Response) {
    const path = req.path;
    const options = this.activePots.get(path);
    
    if (!options) {
      // Should never happen as middleware should filter
      return res.status(404).send({ error: 'Not found' });
    }
    
    // Record the access attempt
    if (options.logActivity) {
      console.warn(`🍯 HONEYPOT ACCESS: ${path} from IP ${req.ip}`);
      
      // Track as security threat
      SecurityMonitorService.recordSecurityThreat({
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') || 'unknown',
        timestamp: new Date().toISOString(),
        threatType: 'HONEYPOT_ACCESS',
        confidence: (options.threatScore || 50) / 100,
        details: `Attempted to access honeypot resource: ${path}`,
        recommendations: [
          'Block this IP address if repeated attempts occur',
          'Monitor this IP for other suspicious activities',
          'Review server logs for additional access attempts'
        ],
        metadata: {
          method: req.method,
          path: path,
          query: req.query,
          headers: req.headers
        }
      });
    }
    
    // Optionally delay the response to waste attacker's time
    if (options.delayResponse) {
      setTimeout(() => this.sendHoneypotResponse(req, res), 2000);
    } else {
      this.sendHoneypotResponse(req, res);
    }
  }
  
  /**
   * Generate a response for honeypot requests that appears legitimate
   * but contains no real data
   */
  private static sendHoneypotResponse(req: Request, res: Response) {
    const path = req.path;
    
    // Customize response based on the path to seem realistic
    if (path.includes('admin')) {
      return res.status(403).send({
        error: 'Access forbidden',
        message: 'Valid admin credentials required'
      });
    }
    
    if (path.includes('.env') || path.includes('config')) {
      return res.status(404).send('File not found');
    }
    
    if (path.includes('/api/')) {
      // For API endpoints, return a realistic-looking API response
      return res.status(401).json({
        status: 'error',
        code: 'UNAUTHORIZED',
        message: 'Authentication required for this resource',
        timestamp: new Date().toISOString()
      });
    }
    
    // Default response for other honeypots
    res.status(404).send('Not found');
  }
  
  /**
   * Create a canary token that can detect when it's accessed
   */
  static createCanaryToken(path?: string): string {
    const token = Math.random().toString(36).substring(2, 15) + 
                  Math.random().toString(36).substring(2, 15);
    
    const canaryPath = path || `/api/token/${token}`;
    
    this.canaryTokens.set(token, {
      path: canaryPath,
      created: Date.now()
    });
    
    // Setup a honeypot for this canary token
    this.setupHoneypot(canaryPath, {
      alertOnAccess: true,
      threatScore: 90,
      delayResponse: true
    });
    
    return token;
  }
  
  /**
   * Check if a path is a honeypot
   */
  static isHoneypot(path: string): boolean {
    return this.activePots.has(path);
  }
  
  /**
   * Get all active honeypot paths
   */
  static getActiveHoneypots(): string[] {
    return Array.from(this.activePots.keys());
  }
  
  /**
   * Handle a canary token being accessed
   */
  static handleCanaryTokenAccess(token: string, context: string, req: Request) {
    const canaryInfo = this.canaryTokens.get(token);
    
    if (!canaryInfo) return false;
    
    console.warn(`🐦 CANARY TOKEN ACCESSED: ${token} in context: ${context}`);
    
    // Record a high-confidence threat
    SecurityMonitorService.recordSecurityThreat({
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
      timestamp: new Date().toISOString(),
      threatType: 'CANARY_TOKEN_TRIGGERED',
      confidence: 0.95,
      details: `Canary token accessed in context: ${context}`,
      recommendations: [
        'Block this IP address immediately',
        'Investigate how the token was discovered',
        'Check for data exfiltration from the system'
      ],
      metadata: {
        token: token,
        context: context,
        tokenCreated: new Date(canaryInfo.created).toISOString(),
        accessMethod: req.method,
        headers: req.headers
      }
    });
    
    return true;
  }
}

export default HoneypotService;
