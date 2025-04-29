/**
 * TLS Fingerprinting Module
 * 
 * This module provides TLS (Transport Layer Security) fingerprinting techniques
 * to identify clients even when they use VPNs or other methods to disguise their identity.
 * 
 * Note: In a production environment, this would require integration with the web server
 * or load balancer that handles the TLS termination (like NGINX, Apache, or Cloudflare).
 * This implementation focuses on the processing and analysis of TLS fingerprints but would
 * need additional infrastructure to capture the actual TLS handshake data.
 */

import { db } from './db';
import { sql } from 'drizzle-orm';
import { SecurityMonitorService } from './securityMonitorService';
import crypto from 'crypto';

interface TlsFingerprint {
  id?: number;
  sessionId: string;
  ipAddress: string;
  timestamp: string;
  clientHello?: {
    version: string;
    cipherSuites: string[];
    compressionMethods: string[];
    extensions: Record<string, any>;
  };
  ja3Fingerprint?: string;
  ja3Hash?: string;
  anomalyScore: number;
  notes: string[];
}

// Known JA3 hashes for common browsers
const KNOWN_BROWSER_HASHES: Record<string, string[]> = {
  'Chrome': [
    '94c485bca29d5392be53f2b8cf7f4304',
    '0cce427956bd1d13dac84f3259a3b745',
    '1a072ec9b56902e72bca8438e498f399'
  ],
  'Firefox': [
    '579e5c55359af64e85bfbf1671f1318f',
    '9290ec98fcbcc7322365d3a85e1f8bf1',
    'd8ae2cc98c7f9f4857bd7a2fcfe5099b'
  ],
  'Safari': [
    'bf3e0b9eb646cf5f32e5ec0b9f5b569a',
    '9ecc9d0dc06b71261fe3f141c1980758',
    'e57086f4ee0ca5858494fc2ee77d361e'
  ],
  'Edge': [
    'eb1e94f7ac34109e0a97f3b17ae4888d',
    '4885e43865e1dd3c6be941520a493bcf',
    'c4d8adf8c58e8a94522b2b6ce36c33f7'
  ],
  'Automated Tools': [
    'a88cd339c46060cd1d60deb3d293c54f', // curl
    '05304af18a0e29d65c79b71c9d4891fe', // wget
    '4d7a28d6f2263ed61de88ca66eb011e3', // Python requests
    '34e0d8a5aa10897cf3c08a57428de227', // Golang http client
    '6734f37431670b3ab4292b8f60f29984', // Scrapy
    'c2039218139f5e9bc87320351121f5bd'  // Headless Chrome
  ]
};

/**
 * Process a JA3 fingerprint from a client TLS handshake
 * 
 * In a real implementation, this would be called by web server middleware that
 * captures the TLS handshake data.
 */
export async function processTlsFingerprint(
  sessionId: string,
  ipAddress: string,
  clientHello: any
): Promise<TlsFingerprint> {
  const timestamp = new Date().toISOString();
  
  // Generate JA3 fingerprint
  // JA3 format: TLSVersion,Ciphers,Extensions,EllipticCurves,EllipticCurvePointFormats
  const tlsVersion = clientHello.version;
  const cipherSuites = clientHello.cipherSuites.join('-');
  
  // Extract extensions, elliptic curves, and point formats
  let extensions = '';
  let ellipticCurves = '';
  let pointFormats = '';
  
  if (clientHello.extensions) {
    extensions = Object.keys(clientHello.extensions).sort().join('-');
    
    if (clientHello.extensions['10'] /* supported_groups / elliptic curves */) {
      ellipticCurves = clientHello.extensions['10'].join('-');
    }
    
    if (clientHello.extensions['11'] /* ec_point_formats */) {
      pointFormats = clientHello.extensions['11'].join('-');
    }
  }
  
  // Construct JA3 fingerprint
  const ja3Fingerprint = `${tlsVersion},${cipherSuites},${extensions},${ellipticCurves},${pointFormats}`;
  
  // Generate JA3 hash (MD5 hash of the fingerprint)
  const ja3Hash = crypto.createHash('md5').update(ja3Fingerprint).digest('hex');
  
  // Calculate anomaly score
  let anomalyScore = 0;
  const notes: string[] = [];
  
  // Determine browser type from JA3 hash
  let matchedBrowser = '';
  for (const [browser, hashes] of Object.entries(KNOWN_BROWSER_HASHES)) {
    if (hashes.includes(ja3Hash)) {
      matchedBrowser = browser;
      break;
    }
  }
  
  if (matchedBrowser) {
    notes.push(`TLS fingerprint matches ${matchedBrowser}`);
    
    // If matched to automated tools, increase anomaly score
    if (matchedBrowser === 'Automated Tools') {
      anomalyScore += 70;
      notes.push('TLS fingerprint matches known automated tool or scraper');
    }
  } else {
    anomalyScore += 30;
    notes.push('Unknown TLS fingerprint');
  }
  
  // Check for incoherent TLS settings
  if (clientHello.cipherSuites.length < 5) {
    anomalyScore += 40;
    notes.push('Suspicious: Small number of cipher suites');
  }
  
  if (!clientHello.extensions || Object.keys(clientHello.extensions).length < 5) {
    anomalyScore += 30;
    notes.push('Suspicious: Few or no TLS extensions');
  }
  
  // Compare with historical fingerprints for this IP
  try {
    const result = await db.execute(sql`
      SELECT ja3_hash, COUNT(*) as count
      FROM tls_fingerprints
      WHERE ip_address = ${ipAddress}
      GROUP BY ja3_hash
      ORDER BY count DESC
      LIMIT 1
    `);
    
    if (result.rows && result.rows.length > 0) {
      const commonHash = result.rows[0].ja3_hash;
      
      if (commonHash !== ja3Hash) {
        anomalyScore += 25;
        notes.push('TLS fingerprint differs from historical fingerprints for this IP');
      }
    }
  } catch (error) {
    console.error('Error comparing with historical TLS fingerprints:', error);
  }
  
  // Create the TLS fingerprint object
  const fingerprint: TlsFingerprint = {
    sessionId,
    ipAddress,
    timestamp,
    clientHello,
    ja3Fingerprint,
    ja3Hash,
    anomalyScore: Math.min(100, anomalyScore),
    notes: notes.length ? notes : ['No TLS anomalies detected']
  };
  
  // Store the fingerprint
  await storeTlsFingerprint(fingerprint);
  
  // Report high anomaly scores to security monitoring
  if (anomalyScore > 70) {
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress,
      userAgent: 'TLS client', // User agent not available at TLS layer
      timestamp,
      threatType: 'SUSPICIOUS_TLS_FINGERPRINT',
      confidence: anomalyScore / 100,
      details: `Suspicious TLS fingerprint detected (score: ${anomalyScore}/100)`,
      recommendations: [
        'Verify if this is a legitimate client application',
        'Consider blocking this TLS fingerprint pattern',
        'Monitor for additional suspicious activities from this IP'
      ],
      metadata: {
        ja3Hash,
        ja3Fingerprint,
        matchedBrowser: matchedBrowser || 'Unknown',
        notes
      }
    });
  }
  
  return fingerprint;
}

/**
 * Check if a JA3 hash is blacklisted
 */
export async function isBlacklistedJa3Hash(hash: string): Promise<boolean> {
  try {
    const result = await db.execute(sql`
      SELECT COUNT(*) as count
      FROM blacklisted_ja3_hashes
      WHERE hash = ${hash}
    `);
    
    return result.rows && result.rows[0] && result.rows[0].count > 0;
  } catch (error) {
    console.error('Error checking blacklisted JA3 hash:', error);
    return false;
  }
}

/**
 * Store a TLS fingerprint in the database
 */
async function storeTlsFingerprint(fingerprint: TlsFingerprint): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO tls_fingerprints (
        session_id,
        ip_address,
        timestamp,
        client_hello,
        ja3_fingerprint,
        ja3_hash,
        anomaly_score,
        notes
      ) VALUES (
        ${fingerprint.sessionId},
        ${fingerprint.ipAddress},
        ${fingerprint.timestamp},
        ${JSON.stringify(fingerprint.clientHello || null)},
        ${fingerprint.ja3Fingerprint || null},
        ${fingerprint.ja3Hash || null},
        ${fingerprint.anomalyScore},
        ${JSON.stringify(fingerprint.notes)}
      )
    `);
    
    console.log(`Stored TLS fingerprint for session ${fingerprint.sessionId} with anomaly score ${fingerprint.anomalyScore}`);
  } catch (error) {
    console.error('Error storing TLS fingerprint:', error);
  }
}

/**
 * Add a JA3 hash to the blacklist
 */
export async function blacklistJa3Hash(
  hash: string,
  reason: string,
  expiresInHours?: number
): Promise<void> {
  try {
    const expiresAt = expiresInHours ? 
      new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString() : 
      null;
    
    await db.execute(sql`
      INSERT INTO blacklisted_ja3_hashes (
        hash,
        reason,
        blacklisted_at,
        expires_at
      ) VALUES (
        ${hash},
        ${reason},
        CURRENT_TIMESTAMP,
        ${expiresAt}
      )
      ON CONFLICT (hash) 
      DO UPDATE SET 
        reason = ${reason},
        blacklisted_at = CURRENT_TIMESTAMP,
        expires_at = ${expiresAt}
    `);
    
    console.log(`Blacklisted JA3 hash ${hash} ${expiresInHours ? `for ${expiresInHours} hours` : 'permanently'}`);
  } catch (error) {
    console.error('Error blacklisting JA3 hash:', error);
  }
}

/**
 * Create necessary database tables for TLS fingerprinting
 */
export async function createTlsFingerprintingTables(): Promise<void> {
  try {
    // Create tls_fingerprints table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS tls_fingerprints (
        id SERIAL PRIMARY KEY,
        session_id TEXT NOT NULL,
        ip_address TEXT NOT NULL,
        timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
        client_hello JSONB,
        ja3_fingerprint TEXT,
        ja3_hash TEXT,
        anomaly_score INTEGER NOT NULL,
        notes TEXT[])
    `);
    
    // Create blacklisted_ja3_hashes table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS blacklisted_ja3_hashes (
        id SERIAL PRIMARY KEY,
        hash TEXT NOT NULL UNIQUE,
        reason TEXT NOT NULL,
        blacklisted_at TIMESTAMP WITH TIME ZONE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE)
    `);
    
    console.log('TLS fingerprinting tables created or verified');
  } catch (error) {
    console.error('Error creating TLS fingerprinting tables:', error);
  }
}

/**
 * Instructions for integrating with common web servers
 */
export function getTlsIntegrationInstructions(): string {
  return `
    To fully implement TLS fingerprinting, you need to integrate with your web server or proxy.
    Here are instructions for common setups:
    
    NGINX Integration:
    1. Install the ja3 module: https://github.com/fooinha/nginx-ssl-ja3
    2. Add to your NGINX configuration:
       ssl_ja3_fingerprint on;
       log_format ja3 '$remote_addr - $remote_user [$time_local] "$request" '
                   '$status $body_bytes_sent "$http_referer" "$http_user_agent" '
                   '"$ssl_ja3_fingerprint"';
       access_log /var/log/nginx/ja3.log ja3;
    3. Create a script to parse the logs and send data to your API
    
    Apache Integration:
    1. Use mod_ssl and ModSecurity
    2. Configure ModSecurity to log TLS handshake data
    3. Create a script to parse logs and calculate JA3 fingerprints
    
    Cloudflare Integration:
    1. Enable Cloudflare Logs (Enterprise plan)
    2. Use Logpush to send logs to your processing service
    3. Parse the logs for TLS information
    
    HAProxy Integration:
    1. Configure HAProxy to use the JA3 functionality
    2. Add to your config: 
       log-format %ci:%cp\ [%t]\ %ft\ %b/%s\ %Tw/%Tc/%Tt\ %B\ %ts\ %ac/%fc/%bc/%sc/%rc\ %sq/%bq\ %sslc\ %sslv\ %{+Q}[ssl_fc_cipher]\ %{+Q}[ssl_fc_has_early]\ %{+Q}[ssl_fc_alpn]\ %{+Q}[ssl_fc_protocol]\ %{+Q}[ssl_c_ja3]
    
    Node.js Integration (without reverse proxy):
    1. Use a TLS-terminating library like Node's built-in TLS module
    2. Capture client hello with a custom handler
    3. Calculate JA3 fingerprint manually
    4. Send to your API
  `;
}
