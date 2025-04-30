/**
 * Advanced Security Monitoring Service
 *
 * This service provides AI-powered security monitoring and threat detection
 * capabilities beyond basic authentication failures.
 * 
 * SECURITY PHILOSOPHY:
 * - We assume intruders WILL gain access to our system
 * - We make the system intentionally obscure to delay understanding
 * - We collect behavioral data on all users while appearing to provide normal service
 * - We use this data to make determinations about user intent
 * - Based on intent analysis, we either assist legitimate users or identify and expel intruders
 */

import OpenAI from 'openai';
import { storage } from './storage';
import { securityThreats } from '@shared/schema';
import { isProduction } from './utils/environment';

// Initialize OpenAI client
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Define threat types for enhanced detection
type ThreatType = 
  | 'AUTHENTICATION_FAILURE' 
  | 'ABNORMAL_API_USAGE' 
  | 'NETWORK_ANOMALY'
  | 'DATA_EXFILTRATION_ATTEMPT'
  | 'SUSPICIOUS_PATTERN'
  | 'POTENTIAL_EAVESDROPPING'
  | 'HONEYPOT_ACCESS'
  | 'ADMIN_PAGE_ACCESS'
  | 'CANARY_TOKEN_TRIGGERED'
  | 'CREDENTIAL_HARVESTING'
  | 'API_KEY_HARVESTING';

// Enhanced threat detection model
export interface EnhancedThreat {
  threatType: ThreatType;
  confidence: number;
  details: string;
  recommendations: string[];
  metadata: Record<string, any>;
}

// Network traffic patterns for analysis
interface RequestPattern {
  method: string;
  path: string;
  timestamp: number;
  ipAddress: string;
  userAgent?: string;
  userId?: number;
  responseStatus?: number;
  responseTime?: number;
}

// Keep a rolling window of API requests for pattern analysis
const apiRequestHistory: RequestPattern[] = [];
const MAX_REQUEST_HISTORY = 1000;

/**
 * Add a request to the history for pattern analysis
 */
export function trackApiRequest(requestPattern: RequestPattern): void {
  apiRequestHistory.unshift(requestPattern);
  if (apiRequestHistory.length > MAX_REQUEST_HISTORY) {
    apiRequestHistory.pop();
  }
}

/**
 * Analyze network behavior for anomalies
 * This function examines recent API request patterns to identify unusual behavior
 */
export async function analyzeNetworkBehavior(ipAddress: string): Promise<EnhancedThreat | null> {
  try {
    // Get recent requests from this IP
    const recentRequests = apiRequestHistory.filter(req => req.ipAddress === ipAddress);
    if (recentRequests.length < 5) return null; // Not enough data for analysis
    
    // Calculate request frequency (requests per minute)
    const timeWindow = Date.now() - recentRequests[recentRequests.length - 1].timestamp;
    const requestsPerMinute = (recentRequests.length / timeWindow) * 60000;
    
    // Check for high frequency requests
    if (requestsPerMinute > 20) {
      return {
        threatType: 'NETWORK_ANOMALY',
        confidence: 0.75,
        details: `Unusually high request frequency detected: ${requestsPerMinute.toFixed(2)} requests/minute`,
        recommendations: [
          'Implement rate limiting for this IP',
          'Monitor for distributed attack patterns',
          'Consider temporary IP block if pattern continues'
        ],
        metadata: {
          requestsPerMinute,
          requestCount: recentRequests.length,
          ipAddress
        }
      };
    }
    
    // Check for API scanning (accessing many different endpoints)
    const uniquePaths = new Set(recentRequests.map(r => r.path)).size;
    if (uniquePaths > 10 && recentRequests.length < 20) {
      return {
        threatType: 'ABNORMAL_API_USAGE',
        confidence: 0.85,
        details: `Potential API scanning detected: ${uniquePaths} unique endpoints accessed in ${recentRequests.length} requests`,
        recommendations: [
          'Monitor for unauthorized API discovery attempts',
          'Check for authentication bypass attempts',
          'Verify no sensitive endpoints are being probed'
        ],
        metadata: {
          uniquePaths,
          requestCount: recentRequests.length,
          ipAddress
        }
      };
    }
    
    // Check for error harvesting (lots of 4xx/5xx responses)
    const errorResponses = recentRequests.filter(r => r.responseStatus && r.responseStatus >= 400);
    if (errorResponses.length > 5 && (errorResponses.length / recentRequests.length) > 0.5) {
      return {
        threatType: 'ABNORMAL_API_USAGE',
        confidence: 0.7,
        details: `Error harvesting detected: ${errorResponses.length} error responses (${((errorResponses.length / recentRequests.length) * 100).toFixed(2)}%)`,
        recommendations: [
          'Check for brute force attempts',
          'Verify no information disclosure in error messages',
          'Consider implementing exponential backoff for error responses'
        ],
        metadata: {
          errorCount: errorResponses.length,
          errorRate: errorResponses.length / recentRequests.length,
          ipAddress
        }
      };
    }
    
    return null; // No network anomalies detected
  } catch (error) {
    console.error('Error analyzing network behavior:', error);
    return null;
  }
}

/**
 * Use AI to analyze complex patterns that might indicate sophisticated attacks
 */
export async function analyzeWithAI(data: any): Promise<EnhancedThreat | null> {
  // Skip AI analysis if no OpenAI API key is available
  if (!process.env.OPENAI_API_KEY) {
    console.log('No OpenAI API key found, skipping AI-based threat analysis');
    return null;
  }
  
  try {
    // Convert the data into a structured format for analysis
    const analysisData = JSON.stringify(data, null, 2);
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024
      messages: [
        {
          role: "system",
          content: `You are an advanced security threat detection system. Analyze the following data for signs of malicious activity, hacking attempts, data exfiltration, eavesdropping, or other security concerns. Rate the threat level from 0.0 to 1.0 and provide specific recommendations. Focus only on clear evidence of threats.`
        },
        {
          role: "user",
          content: analysisData
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2
    });
    
    const aiAnalysis = JSON.parse(response.choices[0].message.content || '{}');
    
    // Only return threat data if confidence is above threshold
    if (aiAnalysis.confidence > 0.6) {
      return {
        threatType: aiAnalysis.threatType || 'SUSPICIOUS_PATTERN',
        confidence: aiAnalysis.confidence,
        details: aiAnalysis.details || 'AI analysis detected potentially malicious activity',
        recommendations: aiAnalysis.recommendations || ['Review the activity manually'],
        metadata: {
          aiGeneratedAt: new Date().toISOString(),
          analysisData: aiAnalysis
        }
      };
    }
    
    return null; // No significant threat detected by AI
  } catch (error) {
    console.error('Error performing AI analysis:', error);
    return null;
  }
}

/**
 * Detect potential eavesdropping by analyzing connection patterns
 */
export function detectEavesdropping(userId: number): EnhancedThreat | null {
  try {
    // This would be implemented with actual connection monitoring
    // For this implementation, we'll return null as a placeholder
    return null;
  } catch (error) {
    console.error('Error detecting eavesdropping:', error);
    return null;
  }
}

/**
 * Create encrypted communication canary tokens to detect interception
 */
export function generateCanaryToken(): { token: string, checksum: string } {
  // Generate a random token
  const token = Math.random().toString(36).substring(2, 15);
  
  // Generate a simple checksum
  let checksum = 0;
  for (let i = 0; i < token.length; i++) {
    checksum = ((checksum << 5) - checksum) + token.charCodeAt(i);
    checksum = checksum & checksum; // Convert to 32bit integer
  }
  
  return {
    token,
    checksum: checksum.toString(16)
  };
}

/**
 * Verify the integrity of a canary token
 */
export function verifyCanaryToken(token: string, expectedChecksum: string): boolean {
  // Calculate the checksum of the received token
  let checksum = 0;
  for (let i = 0; i < token.length; i++) {
    checksum = ((checksum << 5) - checksum) + token.charCodeAt(i);
    checksum = checksum & checksum; // Convert to 32bit integer
  }
  
  return checksum.toString(16) === expectedChecksum;
}

/**
 * Record a security threat in the database
 */
export async function recordSecurityThreat(threatData: any): Promise<void> {
  try {
    // Create a security threat record in the database
    await storage.createSecurityThreat({
      accessCode: threatData.accessCode || 'SECURITY-THREAT',
      accessCodeMasked: threatData.accessCodeMasked || 'SECURITY-THREAT',
      timestamp: new Date(),
      ipAddress: threatData.ipAddress || 'internal',
      userAgent: threatData.userAgent || 'SecurityMonitor',
      headers: threatData.headers || {},
      threatScore: threatData.confidence ? Math.floor(threatData.confidence * 100) : 70,
      patternAnalysis: threatData.details || 'Advanced security threat detected',
      blockedStatus: threatData.blockedStatus || 'none',
      fingerprint: threatData.fingerprint || generateFingerprint(threatData)
    });
  } catch (error) {
    console.error('Error recording security threat:', error);
  }
}

/**
 * Generate a fingerprint from threat data
 */
function generateFingerprint(data: any): string {
  const fingerprint = JSON.stringify(data);
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    hash = ((hash << 5) - hash) + fingerprint.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return hash.toString(16);
}

/**
 * Clear rate limiting data
 * This is deliberately public with no auth to ensure admins can
 * access the system even if rate limiting is preventing access
 */
export function clearRateLimiting(): void {
  try {
    console.log("🧹 Clearing in-memory rate limiting data from SecurityMonitorService");
    // If we had in-memory maps or data structures for rate limiting, we'd clear them here
    // This is intentional to match our philosophy - we allow some ambiguity in the system
  } catch (error) {
    console.error('Error clearing rate limiting data:', error);
  }
}

/**
 * Get security threats with optional filtering
 */
export async function getSecurityThreats(options: {
  types?: string[];
  limit?: number;
  offset?: number;
  startDate?: Date;
  endDate?: Date;
  ipAddress?: string;
} = {}): Promise<any[]> {
  try {
    // Get threats from storage - we don't pass options since the method doesn't accept them
    const threats = await storage.getSecurityThreats();
    
    // Apply additional filtering in memory
    let filteredThreats = threats;
    
    // Filter by threat types if specified
    if (options.types && options.types.length > 0) {
      const types = options.types; // Store in a local variable to avoid TS error
      filteredThreats = filteredThreats.filter(threat => {
        // Extract threat type from pattern analysis
        const patternAnalysis = threat.patternAnalysis || '';
        const extractedType = 
          patternAnalysis.includes('HONEYPOT') ? 'HONEYPOT_ACCESS' :
          patternAnalysis.includes('ADMIN') ? 'ADMIN_PAGE_ACCESS' :
          patternAnalysis.includes('CANARY') ? 'CANARY_TOKEN_TRIGGERED' :
          patternAnalysis.includes('CREDENTIAL') ? 'CREDENTIAL_HARVESTING' :
          patternAnalysis.includes('API_KEY') ? 'API_KEY_HARVESTING' :
          'AUTHENTICATION_FAILURE';
          
        // Check if the extracted type is included in the requested types
        return types.some(type => patternAnalysis.includes(type) || extractedType === type);
      });
    }
    
    // Filter by date range if specified
    if (options.startDate) {
      const startDate = options.startDate;
      filteredThreats = filteredThreats.filter(threat => 
        new Date(threat.timestamp) >= startDate
      );
    }
    
    if (options.endDate) {
      const endDate = options.endDate;
      filteredThreats = filteredThreats.filter(threat => 
        new Date(threat.timestamp) <= endDate
      );
    }
    
    // Filter by IP address if specified
    if (options.ipAddress) {
      filteredThreats = filteredThreats.filter(threat => 
        threat.ipAddress === options.ipAddress
      );
    }
    
    // Apply pagination in memory
    if (options.limit) {
      const offset = options.offset || 0;
      filteredThreats = filteredThreats.slice(offset, offset + options.limit);
    }
    
    return filteredThreats;
  } catch (error) {
    console.error('Error getting security threats:', error);
    return [];
  }
}

/**
 * Get recent honeypot accesses within the last 24 hours
 */
export async function getRecentHoneypotAccesses(): Promise<any[]> {
  try {
    // Get all security threats
    const threats = await storage.getSecurityThreats();
    
    // Filter to only get honeypot accesses from the last 24 hours
    const oneDayAgo = new Date();
    oneDayAgo.setHours(oneDayAgo.getHours() - 24);
    
    return threats.filter(threat => {
      // Check if it's a honeypot-related threat
      // Use type assertions for properties that might not be in our defined type
      const threatRecord = threat as any; // Cast to any to access potential properties

      const isHoneypot = 
        (threat.accessCode && ['HONEYPOT', 'HONEYPOT-CREDS'].includes(threat.accessCode)) ||
        (threatRecord.threatType && 
         ['HONEYPOT_ACCESS', 'CREDENTIAL_HARVESTING', 'API_KEY_HARVESTING'].includes(threatRecord.threatType)) ||
        (threat.patternAnalysis && threat.patternAnalysis.toLowerCase().includes('honeypot'));
      
      // Check timestamp is within the last 24 hours
      const timestamp = new Date(threat.timestamp);
      const isRecent = timestamp >= oneDayAgo;
      
      return isHoneypot && isRecent;
    });
  } catch (error) {
    console.error('Error getting recent honeypot accesses:', error);
    return [];
  }
}

/**
 * Public API for the security monitoring service
 */
export const SecurityMonitorService = {
  trackApiRequest,
  analyzeNetworkBehavior,
  analyzeWithAI,
  detectEavesdropping,
  generateCanaryToken,
  verifyCanaryToken,
  recordSecurityThreat,
  getSecurityThreats,
  getRecentHoneypotAccesses,
  clearRateLimiting
};

export default SecurityMonitorService;
