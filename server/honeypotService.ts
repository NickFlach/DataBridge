/**
 * Honeypot Service
 *
 * This service provides honeypot trap management functionality
 * to detect and track potential attackers.
 */

import { storage } from './storage';
import { SecurityMonitorService } from './securityMonitorService';

// Define honeypot trap paths
const HONEYPOT_PATHS = [
  '/admin',
  '/wp-admin',
  '/phpmyadmin',
  '/.env',
  '/config.php',
  '/api/debug',
  '/api/internal/users'
];

// Define credential honeypot paths that will attempt to harvest credentials
const CREDENTIAL_HONEYPOTS = [
  '/admin',
  '/wp-admin',
  '/phpmyadmin'
];

// Define API key honeypot paths
const API_KEY_HONEYPOTS = [
  '/api/debug',
  '/api/internal/users'
];

/**
 * The honeypot service manages deception-based security traps
 */
export class HoneypotService {
  private static instance: HoneypotService;
  private honeypotPaths: string[] = [];
  private credentialTraps: string[] = [];
  private apiKeyTraps: string[] = [];
  private standardTraps: string[] = [];
  private initialized = false;
  
  // Private constructor to enforce singleton pattern
  private constructor() {}
  
  /**
   * Get the singleton instance
   */
  public static getInstance(): HoneypotService {
    if (!HoneypotService.instance) {
      HoneypotService.instance = new HoneypotService();
    }
    return HoneypotService.instance;
  }
  
  /**
   * Get total number of active honeypot traps
   */
  public getActiveTrapCount(): number {
    return this.honeypotPaths.length;
  }
  
  /**
   * Get number of credential harvesting traps
   */
  public getCredentialTrapCount(): number {
    return this.credentialTraps.length;
  }
  
  /**
   * Get number of API key harvesting traps
   */
  public getApiKeyTrapCount(): number {
    return this.apiKeyTraps.length;
  }
  
  /**
   * Get number of standard access traps
   */
  public getStandardTrapCount(): number {
    return this.standardTraps.length;
  }
  
  /**
   * Initialize the honeypot service
   */
  public initialize(): void {
    if (this.initialized) return;
    
    // Register all honeypot paths
    this.honeypotPaths = [...HONEYPOT_PATHS];
    
    // Categorize traps by type
    this.credentialTraps = [...CREDENTIAL_HONEYPOTS];
    this.apiKeyTraps = [...API_KEY_HONEYPOTS];
    
    // Standard traps are those that aren't credential or API key traps
    this.standardTraps = this.honeypotPaths.filter(path => 
      !this.credentialTraps.includes(path) && !this.apiKeyTraps.includes(path));
    
    // Only log count of honeypots for security reasons
    console.log(`Honeypot system initialized with ${this.honeypotPaths.length} security traps`);
    this.initialized = true;
  }
  
  /**
   * Check if a path is a honeypot
   */
  public isHoneypot(path: string): boolean {
    return this.honeypotPaths.some(honeypotPath => 
      path === honeypotPath || path.startsWith(honeypotPath + '/'));
  }
  
  /**
   * Get the type of honeypot
   */
  public getHoneypotType(path: string): string {
    if (CREDENTIAL_HONEYPOTS.some(p => path === p || path.startsWith(p + '/'))) {
      return 'CREDENTIAL_HARVESTING';
    }
    
    if (API_KEY_HONEYPOTS.some(p => path === p || path.startsWith(p + '/'))) {
      return 'API_KEY_HARVESTING';
    }
    
    return 'HONEYPOT_ACCESS';
  }
  
  /**
   * Record a honeypot access
   */
  public async recordAccess(req: any): Promise<void> {
    const path = req.path;
    const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';
    const method = req.method;
    const query = req.query;
    const body = req.body;
    const headers = req.headers;
    
    // Determine the threat type
    const threatType = this.getHoneypotType(path);
    
    // Generate appropriate details based on threat type
    let details = '';
    let confidence = 0.75;
    
    if (threatType === 'CREDENTIAL_HARVESTING') {
      details = `Attempted to access credential harvesting honeypot at ${path}`;
      confidence = 0.85;
    } else if (threatType === 'API_KEY_HARVESTING') {
      details = `Attempted to access API key harvesting honeypot at ${path}`;
      confidence = 0.8;
    } else {
      details = `Accessed honeypot trap at ${path}`;
      confidence = 0.75;
    }
    
    // Log the access (with masked path for security)
    console.warn(`🍯 Security trap accessed from IP ${ipAddress} (details recorded securely)`);
    
    // Record the access in security monitoring
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress,
      userAgent,
      timestamp: new Date().toISOString(),
      accessCode: 'HONEYPOT',
      accessCodeMasked: 'HONEYPOT',
      threatType,
      threatScore: Math.round(confidence * 100),
      patternAnalysis: details,
      metadata: {
        path,
        method,
        query,
        body,
        headers
      }
    });
  }
  
  /**
   * Process credentials submitted to a honeypot
   */
  public async processCredentials(credentials: any, req: any): Promise<void> {
    const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';
    const referer = req.get('referer') || 'unknown';
    
    // Extract credential information
    const username = credentials.username || credentials.user || credentials.email || 'unknown';
    const password = credentials.password || credentials.pass || 'unknown';
    
    // Log the credential harvesting attempt (with masked details)
    console.warn(`🍯 Credential harvesting attempt detected (details recorded securely)`);
    
    // Record the attempt in security monitoring
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress,
      userAgent,
      timestamp: new Date().toISOString(),
      accessCode: 'HONEYPOT-CREDS',
      accessCodeMasked: 'HONEYPOT-CREDS',
      threatType: 'CREDENTIAL_HARVESTING',
      threatScore: 95, // High confidence for credential harvesting attempts
      patternAnalysis: `Attempted to use credentials in honeypot trap: username '${username}' with password`,
      blockedStatus: 'temporary', // Automatically add temporary block
      metadata: {
        username,
        passwordLength: password.length,
        referer,
        honeypot: true
      }
    });
  }
  
  /**
   * Get the list of active honeypot paths
   */
  public getActiveHoneypots(): string[] {
    return [...this.honeypotPaths];
  }
}

// Export singleton instance
export default HoneypotService.getInstance();
