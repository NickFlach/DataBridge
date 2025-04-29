/**
 * Advanced Security Fingerprinting Module
 * 
 * This module provides advanced techniques to fingerprint and identify potential attackers
 * even when they use techniques like VPNs to mask their true identity.
 */

import crypto from 'crypto';
import { Request } from 'express';
import { SecurityMonitorService } from './securityMonitorService';
import { db } from './db';
import { sql } from 'drizzle-orm';

// Interfaces for various fingerprinting techniques
interface BrowserFingerprint {
  userAgent: string;
  acceptHeaders: string;
  languages: string;
  colorDepth?: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
  screenResolution?: string;
  timezone?: string;
  timezoneOffset?: number;
  sessionStorage?: boolean;
  localStorage?: boolean;
  indexedDb?: boolean;
  plugins?: string[];
  canvas?: string;
  webgl?: string;
  fonts?: string[];
  audio?: string;
}

interface BehavioralProfile {
  navigationPattern: string[];
  interactionSpeed: number;
  keyboardPatterns?: unknown;
  mousePatterns?: unknown;
  formFillingSpeed?: number;
  sessionDuration?: number;
  accessPatterns?: Record<string, number>;
  errorRate?: number;
}

interface HeaderAnalysis {
  headerOrdering: string;
  headerPresence: string[];
  headerCapitalization: string;
  connectionSpecifics: string;
  tlsFingerprint?: string;
  http2Settings?: unknown;
  cookieSupport: boolean;
}

interface ContextAnalysis {
  geoConsistency: boolean;
  impossibleTravel: boolean;
  deviceSwitching: boolean;
  timePatternAnomaly: boolean;
  networkLatency: number;
  asn?: string;
  ipReputation?: number;
}

interface SecurityFingerprint {
  id?: number;
  ipAddress: string;
  timestamp: string;
  fingerprintHash: string;
  browserFingerprint?: BrowserFingerprint;
  headerAnalysis?: HeaderAnalysis;
  behavioralProfile?: BehavioralProfile;
  contextAnalysis?: ContextAnalysis;
  riskScore: number;
  confidenceLevel: number;
  notes: string[];
}

/**
 * Computes a browser fingerprint from request and client-provided data
 */
export function computeBrowserFingerprint(req: Request, clientData?: any): BrowserFingerprint {
  // Start with server-observable data
  const fingerprint: BrowserFingerprint = {
    userAgent: req.headers['user-agent'] || 'unknown',
    acceptHeaders: req.headers['accept'] || 'unknown',
    languages: req.headers['accept-language'] || 'unknown',
  };

  // Add client-provided data if available
  if (clientData) {
    fingerprint.colorDepth = clientData.colorDepth;
    fingerprint.deviceMemory = clientData.deviceMemory;
    fingerprint.hardwareConcurrency = clientData.hardwareConcurrency;
    fingerprint.screenResolution = clientData.screenResolution;
    fingerprint.timezone = clientData.timezone;
    fingerprint.timezoneOffset = clientData.timezoneOffset;
    fingerprint.sessionStorage = clientData.sessionStorage;
    fingerprint.localStorage = clientData.localStorage;
    fingerprint.indexedDb = clientData.indexedDb;
    fingerprint.plugins = clientData.plugins;
    fingerprint.canvas = clientData.canvas; 
    fingerprint.webgl = clientData.webgl;
    fingerprint.fonts = clientData.fonts;
    fingerprint.audio = clientData.audio;
  }
  
  return fingerprint;
}

/**
 * Calculate a hash from the browser fingerprint to uniquely identify browsers
 */
export function hashBrowserFingerprint(fingerprint: BrowserFingerprint): string {
  const fingerprintString = JSON.stringify(fingerprint);
  return crypto.createHash('sha256').update(fingerprintString).digest('hex');
}

/**
 * Analyzes HTTP headers for suspicious patterns
 */
export function analyzeHeaders(req: Request): HeaderAnalysis {
  const headers = req.headers;
  const headerNames = Object.keys(headers);
  
  // Track header ordering
  const headerOrdering = headerNames.join(',');
  
  // Check capitalization patterns (often unique to specific tools)
  const headerCapitalization = headerNames
    .map(h => h.split('-').map(part => part.charAt(0)).join(''))
    .join('');
  
  // Connection-specific headers
  const connectionSpecifics = [
    headers.connection,
    headers['proxy-connection'],
    headers['keep-alive'],
    headers.pragma,
    headers.via
  ].filter(Boolean).join(';');

  return {
    headerOrdering,
    headerPresence: headerNames,
    headerCapitalization,
    connectionSpecifics,
    cookieSupport: !!headers.cookie,
  };
}

/**
 * Analyze behavior based on session interactions
 */
export function analyzeBehavior(sessionData: any): BehavioralProfile {
  // This would typically work with data collected over time
  // For now, we'll return a simple structure
  return {
    navigationPattern: sessionData.navigationHistory || [],
    interactionSpeed: sessionData.averageInteractionSpeed || 0,
    keyboardPatterns: sessionData.keyboardData,
    mousePatterns: sessionData.mouseData,
    formFillingSpeed: sessionData.formFillingSpeed,
    sessionDuration: sessionData.duration,
    accessPatterns: sessionData.accessPatterns,
    errorRate: sessionData.errorRate,
  };
}

/**
 * Analyze contextual factors for suspicious patterns
 */
export function analyzeContext(req: Request, historicalData: any): ContextAnalysis {
  const currentIp = req.ip || req.socket.remoteAddress || 'unknown';
  const currentTimestamp = new Date();
  const currentUserAgent = req.headers['user-agent'];
  
  // If we have historical data about this user (or session)
  const prevIp = historicalData?.lastIp;
  const prevTimestamp = historicalData?.lastTimestamp ? new Date(historicalData.lastTimestamp) : null;
  const prevUserAgent = historicalData?.lastUserAgent;
  
  const impossibleTravel = false; // Would need geolocation data to determine this
  const deviceSwitching = prevUserAgent && currentUserAgent !== prevUserAgent;
  
  // Check time pattern anomaly (e.g., user normally logs in during business hours)
  const currentHour = currentTimestamp.getHours();
  const timePatternAnomaly = historicalData?.usualHours ? 
    !historicalData.usualHours.includes(currentHour) : false;
  
  // Network latency would be collected from client timing data
  const networkLatency = historicalData?.networkLatency || 0;
  
  return {
    geoConsistency: prevIp === currentIp, // Very basic check
    impossibleTravel,
    deviceSwitching,
    timePatternAnomaly,
    networkLatency,
    asn: historicalData?.asn,
    ipReputation: historicalData?.ipReputation,
  };
}

/**
 * Calculate a risk score based on all fingerprinting factors
 */
export function calculateRiskScore(
  browserFingerprint: BrowserFingerprint,
  headerAnalysis: HeaderAnalysis,
  behavioralProfile: BehavioralProfile,
  contextAnalysis: ContextAnalysis
): number {
  let score = 0;
  const factors: Record<string, number> = {};
  
  // Browser fingerprint factors
  if (!browserFingerprint.userAgent || browserFingerprint.userAgent === 'unknown') {
    factors.missingUserAgent = 30;
  }
  
  if (browserFingerprint.userAgent?.includes('curl') || 
      browserFingerprint.userAgent?.includes('python') ||
      browserFingerprint.userAgent?.includes('wget')) {
    factors.automatedTool = 50;
  }
  
  // Header analysis factors
  if (headerAnalysis.headerOrdering.length < 5) {
    factors.unusualHeaderCount = 20;
  }
  
  if (!headerAnalysis.cookieSupport) {
    factors.noCookieSupport = 15;
  }
  
  // Context analysis factors
  if (!contextAnalysis.geoConsistency) {
    factors.differentIpAddress = 10;
  }
  
  if (contextAnalysis.deviceSwitching) {
    factors.deviceChanged = 15;
  }
  
  if (contextAnalysis.timePatternAnomaly) {
    factors.unusualTimeOfAccess = 20;
  }
  
  if (contextAnalysis.impossibleTravel) {
    factors.impossibleTravel = 80; // High risk factor
  }
  
  // Behavior analysis factors
  if (behavioralProfile.interactionSpeed > 1000) { // Threshold for "too fast" interactions
    factors.suspiciousInteractionSpeed = 40;
  }
  
  if (behavioralProfile.navigationPattern.length < 2) {
    factors.limitedNavigation = 15;
  }
  
  // Calculate total score
  score = Object.values(factors).reduce((total, value) => total + value, 0);
  
  // Cap at 100
  return Math.min(100, score);
}

/**
 * Records a security fingerprint in the database
 */
export async function recordSecurityFingerprint(fingerprint: SecurityFingerprint): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO security_fingerprints (
        ip_address, 
        timestamp, 
        fingerprint_hash, 
        browser_data,
        header_data,
        behavioral_data,
        context_data,
        risk_score,
        confidence_level,
        notes
      ) VALUES (
        ${fingerprint.ipAddress},
        ${fingerprint.timestamp},
        ${fingerprint.fingerprintHash},
        ${JSON.stringify(fingerprint.browserFingerprint)},
        ${JSON.stringify(fingerprint.headerAnalysis)},
        ${JSON.stringify(fingerprint.behavioralProfile)},
        ${JSON.stringify(fingerprint.contextAnalysis)},
        ${fingerprint.riskScore},
        ${fingerprint.confidenceLevel},
        ${JSON.stringify(fingerprint.notes)}
      )
    `);
    
    console.log(`Recorded security fingerprint for IP ${fingerprint.ipAddress} with risk score ${fingerprint.riskScore}`);
  } catch (error) {
    console.error('Error recording security fingerprint:', error);
  }
}

/**
 * Generate client-side fingerprinting code that will be sent to the browser
 * to collect additional fingerprinting data
 */
export function generateClientFingerprintingCode(): string {
  return `
    (function() {
      // Collect browser fingerprint data
      let fingerprint = {};
      
      // Basic device info
      fingerprint.colorDepth = screen.colorDepth;
      fingerprint.deviceMemory = navigator.deviceMemory;
      fingerprint.hardwareConcurrency = navigator.hardwareConcurrency;
      fingerprint.screenResolution = screen.width + 'x' + screen.height;
      fingerprint.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      fingerprint.timezoneOffset = new Date().getTimezoneOffset();
      
      // Storage availability
      fingerprint.sessionStorage = !!window.sessionStorage;
      fingerprint.localStorage = !!window.localStorage;
      fingerprint.indexedDb = !!window.indexedDB;
      
      // Canvas fingerprinting
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 200;
        canvas.height = 50;
        
        ctx.textBaseline = "top";
        ctx.font = "14px 'Arial'";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#f60";
        ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = "#069";
        ctx.fillText("Fingerprint", 2, 15);
        ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
        ctx.fillText("Fingerprint", 4, 17);
        
        fingerprint.canvas = canvas.toDataURL();
      } catch(e) {
        fingerprint.canvas = 'unsupported';
      }
      
      // WebGL fingerprinting
      try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl');
        
        fingerprint.webgl = {
          vendor: gl.getParameter(gl.VENDOR),
          renderer: gl.getParameter(gl.RENDERER),
          unmaskedVendor: null,
          unmaskedRenderer: null
        };
        
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          fingerprint.webgl.unmaskedVendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
          fingerprint.webgl.unmaskedRenderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
        }
      } catch(e) {
        fingerprint.webgl = 'unsupported';
      }
      
      // Send the data back to the server
      fetch('/api/security/fingerprint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Include any CSRF tokens if required
          'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
        },
        body: JSON.stringify({ fingerprint }),
        credentials: 'include'
      }).catch(console.error);
      
      // Also set up behavioral tracking
      let navigationHistory = [];
      let interactionTimes = [];
      let lastInteractionTime = Date.now();
      
      // Track page navigations
      window.addEventListener('popstate', function() {
        navigationHistory.push({
          url: window.location.href,
          timestamp: Date.now()
        });
      });
      
      // Track user interactions
      const trackInteraction = function() {
        const now = Date.now();
        interactionTimes.push(now - lastInteractionTime);
        lastInteractionTime = now;
        
        // Periodically send behavioral data
        if (interactionTimes.length % 10 === 0) {
          const avgInteractionTime = interactionTimes.reduce((a, b) => a + b, 0) / interactionTimes.length;
          
          fetch('/api/security/behavior', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
            },
            body: JSON.stringify({
              navigationHistory,
              averageInteractionSpeed: avgInteractionTime,
              sessionDuration: Date.now() - performance.timing.navigationStart
            }),
            credentials: 'include'
          }).catch(console.error);
        }
      };
      
      ['click', 'mousemove', 'keydown', 'scroll', 'touchstart'].forEach(function(event) {
        document.addEventListener(event, trackInteraction, { passive: true });
      });
    })();
  `;
}

/**
 * Process a fingerprint challenge response from the client
 */
export async function processFingerprintChallengeResponse(
  req: Request, 
  clientData: any
): Promise<SecurityFingerprint> {
  // Get historical data for this IP/session
  const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
  const sessionId = req.session?.id || 'unknown';
  
  // Get historical data
  const historicalData = await getHistoricalData(ipAddress, sessionId);
  
  // Compute fingerprints
  const browserFingerprint = computeBrowserFingerprint(req, clientData?.fingerprint);
  const headerAnalysis = analyzeHeaders(req);
  const behavioralProfile = analyzeBehavior(clientData || {});
  const contextAnalysis = analyzeContext(req, historicalData);
  
  // Calculate risk score
  const riskScore = calculateRiskScore(
    browserFingerprint,
    headerAnalysis,
    behavioralProfile,
    contextAnalysis
  );
  
  // Calculate confidence level (0-1) based on how much data we have
  const dataPoints = Object.keys(clientData?.fingerprint || {}).length;
  const confidenceLevel = Math.min(1, dataPoints / 10);
  
  // Generate a hash to identify this fingerprint
  const fingerprintHash = hashBrowserFingerprint(browserFingerprint);
  
  // Construct notes based on risk factors
  const notes = [];
  if (riskScore > 70) notes.push('HIGH RISK: Highly suspicious access pattern');
  if (riskScore > 50) notes.push('MEDIUM RISK: Some suspicious indicators');
  if (contextAnalysis.impossibleTravel) notes.push('Impossible travel detected');
  if (contextAnalysis.deviceSwitching) notes.push('Device switching detected');
  
  // Create the fingerprint
  const securityFingerprint: SecurityFingerprint = {
    ipAddress,
    timestamp: new Date().toISOString(),
    fingerprintHash,
    browserFingerprint,
    headerAnalysis,
    behavioralProfile,
    contextAnalysis,
    riskScore,
    confidenceLevel,
    notes: notes.length ? notes : ['No significant risk factors detected']
  };
  
  // If risk score is high, record a security threat
  if (riskScore > 70) {
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress,
      userAgent: req.headers['user-agent'] || 'unknown',
      timestamp: new Date().toISOString(),
      threatType: 'ADVANCED_FINGERPRINTING_ALERT',
      confidence: confidenceLevel,
      details: `High risk access pattern detected (score: ${riskScore}/100)`,
      recommendations: [
        'Review access logs for this fingerprint',
        'Consider blocking this fingerprint pattern',
        'Implement additional verification for this user'
      ],
      metadata: {
        fingerprintHash,
        riskScore,
        notes
      }
    });
  }
  
  // Record the fingerprint in the database
  await recordSecurityFingerprint(securityFingerprint);
  
  return securityFingerprint;
}

/**
 * Get historical data for an IP address or session
 */
async function getHistoricalData(ipAddress: string, sessionId: string): Promise<any> {
  try {
    // Query for historical fingerprints
    const result = await db.execute(sql`
      SELECT * FROM security_fingerprints 
      WHERE ip_address = ${ipAddress} 
      ORDER BY timestamp DESC LIMIT 5
    `);
    
    if (result.rows && result.rows.length > 0) {
      // Combine the historical data
      const historicalData = {
        lastIp: ipAddress,
        lastTimestamp: result.rows[0].timestamp,
        lastUserAgent: JSON.parse(result.rows[0].browser_data).userAgent,
        // Extract usual hours from historical data
        usualHours: Array.from(new Set(result.rows.map(row => {
          return new Date(row.timestamp).getHours();
        }))),
        // Other data points we might want to include
        ipReputation: calculateIpReputation(result.rows),
        networkLatency: 0 // Would be populated from client data
      };
      
      return historicalData;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting historical data:', error);
    return null;
  }
}

/**
 * Calculate reputation score for an IP based on historical data
 */
function calculateIpReputation(historicalRows: any[]): number {
  if (!historicalRows || historicalRows.length === 0) return 50; // Neutral score
  
  // Average the risk scores from historical data
  const totalRiskScore = historicalRows.reduce((sum, row) => sum + row.risk_score, 0);
  const averageRiskScore = totalRiskScore / historicalRows.length;
  
  // Invert the risk score to get a reputation (higher is better)
  return Math.max(0, 100 - averageRiskScore);
}

/**
 * Create necessary database tables for advanced security fingerprinting
 */
export async function createSecurityFingerprintTables(): Promise<void> {
  try {
    // Create the security_fingerprints table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS security_fingerprints (
        id SERIAL PRIMARY KEY,
        ip_address TEXT NOT NULL,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        fingerprint_hash TEXT NOT NULL,
        browser_data JSONB,
        header_data JSONB,
        behavioral_data JSONB,
        context_data JSONB,
        risk_score INTEGER NOT NULL,
        confidence_level FLOAT NOT NULL,
        notes TEXT[])
    `);
    
    console.log('Security fingerprint tables created or verified');
  } catch (error) {
    console.error('Error creating security fingerprint tables:', error);
  }
}

/**
 * Check if a given fingerprint is blocked or restricted
 */
export async function isBlockedFingerprint(fingerprintHash: string): Promise<boolean> {
  try {
    const result = await db.execute(sql`
      SELECT COUNT(*) as count 
      FROM blocked_fingerprints 
      WHERE fingerprint_hash = ${fingerprintHash} 
      AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
    `);
    
    return result.rows && result.rows[0] && result.rows[0].count > 0;
  } catch (error) {
    console.error('Error checking blocked fingerprint:', error);
    return false;
  }
}

/**
 * Block a fingerprint from accessing the system
 */
export async function blockFingerprint(
  fingerprintHash: string, 
  reason: string, 
  expiresInHours?: number
): Promise<void> {
  try {
    const expiresAt = expiresInHours ? 
      new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString() : 
      null;
    
    await db.execute(sql`
      INSERT INTO blocked_fingerprints (
        fingerprint_hash, 
        reason, 
        blocked_at, 
        expires_at
      ) VALUES (
        ${fingerprintHash}, 
        ${reason}, 
        CURRENT_TIMESTAMP, 
        ${expiresAt}
      )
      ON CONFLICT (fingerprint_hash) 
      DO UPDATE SET 
        reason = ${reason},
        blocked_at = CURRENT_TIMESTAMP,
        expires_at = ${expiresAt}
    `);
    
    console.log(`Blocked fingerprint ${fingerprintHash} ${expiresInHours ? `for ${expiresInHours} hours` : 'permanently'}`);
  } catch (error) {
    console.error('Error blocking fingerprint:', error);
  }
}
