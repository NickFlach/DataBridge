/**
 * Header Analysis Module
 * 
 * This module provides advanced HTTP header analysis to detect sophisticated attackers
 * even when they use techniques to mask their identity like VPNs.
 */

import { Request } from 'express';
import { db } from './db';
import { sql } from 'drizzle-orm';
import { SecurityMonitorService } from './securityMonitorService';
import crypto from 'crypto';

interface HeaderProfile {
  id?: number;
  sessionId: string;
  ipAddress: string;
  timestamp: string;
  headerOrdering: string[];
  normalizedHeaders: Record<string, string>;
  headerFingerprint: string;
  suspiciousHeaders: Record<string, string>;
  missingHeaders: string[];
  anomalyScore: number;
  notes: string[];
}

// Common HTTP headers that should be present in legitimate browsers
const EXPECTED_HEADERS = [
  'host',
  'user-agent',
  'accept',
  'accept-language',
  'accept-encoding',
  'connection'
];

// Headers that might indicate automation or scraping tools
const SUSPICIOUS_HEADERS = [
  'x-requested-with',
  'x-forwarded-for',
  'x-real-ip',
  'postman-token',
  'x-scraper',
  'x-crawler',
  'apikey',
  'authorization'
];

// Headers that could indicate proxy usage
const PROXY_HEADERS = [
  'via',
  'forwarded',
  'x-forwarded-proto',
  'x-forwarded-host',
  'proxy-connection',
  'proxy-authenticate',
  'proxy-authorization'
];

/**
 * Analyze HTTP headers from a request to detect anomalies
 */
export async function analyzeHeaders(req: Request): Promise<HeaderProfile> {
  const sessionId = req.session?.id || 'unknown';
  const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
  const timestamp = new Date().toISOString();
  
  // Extract and normalize all headers
  const headers = req.headers;
  const headerOrdering = Object.keys(headers);
  const normalizedHeaders: Record<string, string> = {};
  
  // Normalize headers (convert to lowercase, handle arrays)
  for (const header of headerOrdering) {
    const value = headers[header];
    if (Array.isArray(value)) {
      normalizedHeaders[header.toLowerCase()] = value.join(', ');
    } else if (value !== undefined) {
      normalizedHeaders[header.toLowerCase()] = value;
    }
  }
  
  // Check for missing expected headers
  const missingHeaders = EXPECTED_HEADERS.filter(
    header => !normalizedHeaders[header]
  );
  
  // Check for suspicious headers
  const suspiciousHeaders: Record<string, string> = {};
  for (const header of [...SUSPICIOUS_HEADERS, ...PROXY_HEADERS]) {
    if (normalizedHeaders[header]) {
      suspiciousHeaders[header] = normalizedHeaders[header];
    }
  }
  
  // Calculate header fingerprint
  const headerFingerprint = generateHeaderFingerprint(normalizedHeaders);
  
  // Calculate anomaly score
  let anomalyScore = 0;
  const notes: string[] = [];
  
  // Penalty for missing common headers
  if (missingHeaders.length > 0) {
    const missingScore = Math.min(60, missingHeaders.length * 15);
    anomalyScore += missingScore;
    notes.push(`Missing ${missingHeaders.length} expected headers: ${missingHeaders.join(', ')}`);
  }
  
  // Penalty for suspicious headers
  const suspiciousHeaderCount = Object.keys(suspiciousHeaders).length;
  if (suspiciousHeaderCount > 0) {
    anomalyScore += suspiciousHeaderCount * 10;
    notes.push(`Found ${suspiciousHeaderCount} suspicious headers: ${Object.keys(suspiciousHeaders).join(', ')}`);
  }
  
  // Check for common proxy headers
  const proxyHeaderCount = Object.keys(suspiciousHeaders)
    .filter(header => PROXY_HEADERS.includes(header)).length;
  
  if (proxyHeaderCount > 0) {
    anomalyScore += proxyHeaderCount * 15;
    notes.push(`Proxy headers detected: likely using a proxy or VPN`);
  }
  
  // Check for missing or suspicious User-Agent
  const userAgent = normalizedHeaders['user-agent'] || '';
  if (!userAgent) {
    anomalyScore += 50;
    notes.push('Missing User-Agent header');
  } else if (
    userAgent.includes('curl') ||
    userAgent.includes('wget') ||
    userAgent.includes('python') ||
    userAgent.includes('go-http') ||
    userAgent.includes('bot') ||
    userAgent.includes('script') ||
    userAgent.length < 20
  ) {
    anomalyScore += 40;
    notes.push('Suspicious User-Agent detected: likely automated tool');
  }
  
  // Check for header consistency with known browsers
  if (!normalizedHeaders['accept-language'] && userAgent.includes('Mozilla')) {
    anomalyScore += 30;
    notes.push('Browser claims to be Mozilla but is missing Accept-Language header');
  }
  
  // Compare with historical header profiles
  try {
    const userId = req.session?.userId;
    if (userId) {
      const result = await db.execute(sql`
        SELECT COUNT(*) as count
        FROM header_profiles
        WHERE session_id IN (
          SELECT session_id FROM contextual_profiles 
          WHERE user_id = ${userId}
        )
        AND header_fingerprint = ${headerFingerprint}
      `);
      
      if (result.rows && result.rows[0].count === '0') {
        anomalyScore += 30;
        notes.push('Header fingerprint does not match any previous session for this user');
      }
    }
  } catch (error) {
    console.error('Error comparing with historical header profiles:', error);
  }
  
  // Create the header profile
  const profile: HeaderProfile = {
    sessionId,
    ipAddress,
    timestamp,
    headerOrdering,
    normalizedHeaders,
    headerFingerprint,
    suspiciousHeaders,
    missingHeaders,
    anomalyScore: Math.min(100, anomalyScore),
    notes: notes.length ? notes : ['No header anomalies detected']
  };
  
  // Store the profile
  await storeHeaderProfile(profile);
  
  // Report high anomaly scores to security monitoring
  if (anomalyScore > 70) {
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress,
      userAgent: userAgent || 'unknown',
      timestamp,
      threatType: 'SUSPICIOUS_HEADERS',
      confidence: anomalyScore / 100,
      details: `Suspicious HTTP headers detected (score: ${anomalyScore}/100)`,
      recommendations: [
        'Verify if this is a legitimate client application',
        'Consider blocking this header fingerprint pattern',
        'Monitor for additional suspicious activities from this IP'
      ],
      metadata: {
        headerFingerprint,
        suspiciousHeaders,
        missingHeaders,
        notes
      }
    });
  }
  
  return profile;
}

/**
 * Generate a fingerprint from HTTP headers
 */
function generateHeaderFingerprint(headers: Record<string, string>): string {
  // Create a canonical representation of the headers
  const canonicalHeaders: string[] = [];
  
  // Include selected headers that are useful for fingerprinting
  const fingerprintHeaders = [
    'user-agent',
    'accept',
    'accept-language',
    'accept-encoding',
    'connection',
    'sec-ch-ua',
    'sec-ch-ua-mobile',
    'sec-ch-ua-platform'
  ];
  
  for (const header of fingerprintHeaders) {
    if (headers[header]) {
      canonicalHeaders.push(`${header}=${headers[header]}`);
    }
  }
  
  // Sort to ensure consistent order
  canonicalHeaders.sort();
  
  // Create a hash of the canonical representation
  return crypto
    .createHash('sha256')
    .update(canonicalHeaders.join('|'))
    .digest('hex');
}

/**
 * Check if a header fingerprint is blacklisted
 */
export async function isBlacklistedHeaderFingerprint(fingerprint: string): Promise<boolean> {
  try {
    const result = await db.execute(sql`
      SELECT COUNT(*) as count
      FROM blacklisted_header_fingerprints
      WHERE fingerprint = ${fingerprint}
    `);
    
    return result.rows && result.rows[0] && result.rows[0].count > 0;
  } catch (error) {
    console.error('Error checking blacklisted header fingerprint:', error);
    return false;
  }
}

/**
 * Store a header profile in the database
 */
async function storeHeaderProfile(profile: HeaderProfile): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO header_profiles (
        session_id,
        ip_address,
        timestamp,
        header_ordering,
        normalized_headers,
        header_fingerprint,
        suspicious_headers,
        missing_headers,
        anomaly_score,
        notes
      ) VALUES (
        ${profile.sessionId},
        ${profile.ipAddress},
        ${profile.timestamp},
        ${JSON.stringify(profile.headerOrdering)},
        ${JSON.stringify(profile.normalizedHeaders)},
        ${profile.headerFingerprint},
        ${JSON.stringify(profile.suspiciousHeaders)},
        ${JSON.stringify(profile.missingHeaders)},
        ${profile.anomalyScore},
        ${JSON.stringify(profile.notes)}
      )
    `);
    
    console.log(`Stored header profile for session ${profile.sessionId} with anomaly score ${profile.anomalyScore}`);
  } catch (error) {
    console.error('Error storing header profile:', error);
  }
}

/**
 * Add a header fingerprint to the blacklist
 */
export async function blacklistHeaderFingerprint(
  fingerprint: string,
  reason: string,
  expiresInHours?: number
): Promise<void> {
  try {
    const expiresAt = expiresInHours ? 
      new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString() : 
      null;
    
    await db.execute(sql`
      INSERT INTO blacklisted_header_fingerprints (
        fingerprint,
        reason,
        blacklisted_at,
        expires_at
      ) VALUES (
        ${fingerprint},
        ${reason},
        CURRENT_TIMESTAMP,
        ${expiresAt}
      )
      ON CONFLICT (fingerprint) 
      DO UPDATE SET 
        reason = ${reason},
        blacklisted_at = CURRENT_TIMESTAMP,
        expires_at = ${expiresAt}
    `);
    
    console.log(`Blacklisted header fingerprint ${fingerprint} ${expiresInHours ? `for ${expiresInHours} hours` : 'permanently'}`);
  } catch (error) {
    console.error('Error blacklisting header fingerprint:', error);
  }
}

/**
 * Create necessary database tables for header analysis
 */
export async function createHeaderAnalysisTables(): Promise<void> {
  try {
    // Create header_profiles table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS header_profiles (
        id SERIAL PRIMARY KEY,
        session_id TEXT NOT NULL,
        ip_address TEXT NOT NULL,
        timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
        header_ordering JSONB NOT NULL,
        normalized_headers JSONB NOT NULL,
        header_fingerprint TEXT NOT NULL,
        suspicious_headers JSONB,
        missing_headers JSONB,
        anomaly_score INTEGER NOT NULL,
        notes TEXT[])
    `);
    
    // Create blacklisted_header_fingerprints table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS blacklisted_header_fingerprints (
        id SERIAL PRIMARY KEY,
        fingerprint TEXT NOT NULL UNIQUE,
        reason TEXT NOT NULL,
        blacklisted_at TIMESTAMP WITH TIME ZONE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE)
    `);
    
    console.log('Header analysis tables created or verified');
  } catch (error) {
    console.error('Error creating header analysis tables:', error);
  }
}
