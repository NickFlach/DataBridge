/**
 * Behavioral Analysis Service
 *
 * This service analyzes user behavior patterns to detect anomalies
 * that might indicate account compromise or insider threats.
 * 
 * SECURITY PHILOSOPHY:
 * - We track behavioral patterns without being invasive
 * - We establish baselines for normal behavior per user
 * - We detect deviations that indicate potential compromise
 * - We provide risk scores that can trigger automated responses
 */

import { storage } from './storage';
import { SecurityMonitorService } from './securityMonitorService';
import { db, pool } from './db';

// Define the structure of a behavioral event
export interface BehavioralEvent {
  userId: number;
  eventType: BehavioralEventType;
  timestamp: Date;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  sessionId?: string;
}

// Types of events we track
export type BehavioralEventType = 
  // Authentication events
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILURE'
  | 'PASSWORD_CHANGE'
  | 'LOGOUT'
  // Access events
  | 'ACCESS_SENSITIVE_DATA'
  | 'DOWNLOAD_DATA'
  | 'EXPORT_DATA'
  | 'API_ACCESS'
  // Administrative events
  | 'SETTINGS_CHANGE'
  | 'PERMISSION_CHANGE'
  | 'USER_CREATION'
  | 'USER_MODIFICATION'
  // Content events
  | 'CONTENT_CREATION'
  | 'CONTENT_MODIFICATION'
  | 'CONTENT_DELETION'
  // Navigation events
  | 'PAGE_NAVIGATION'
  | 'FEATURE_USAGE'
  // Time-based events
  | 'OFF_HOURS_ACCESS'
  | 'RAPID_ACTIONS'
  | 'UNUSUAL_PATTERN';

// In-memory storage for behavioral events (recent only)
const recentEvents: BehavioralEvent[] = [];
const MAX_RECENT_EVENTS = 1000; // Limit memory usage

// User baseline profiles
interface UserBaseline {
  userId: number;
  typicalLoginTimes: number[]; // Hours of day (0-23)
  typicalIpAddresses: string[];
  typicalUserAgents: string[];
  avgSessionDuration: number;
  avgActionsPerSession: number;
  lastCalculated: Date;
}

// Store user baselines in memory
const userBaselines = new Map<number, UserBaseline>();

/**
 * Track a user behavioral event
 */
export async function trackBehavioralEvent(event: BehavioralEvent): Promise<void> {
  try {
    // Store in memory for real-time analysis
    recentEvents.unshift(event);
    
    // Maintain maximum size
    if (recentEvents.length > MAX_RECENT_EVENTS) {
      recentEvents.pop();
    }
    
    // Store in database for persistent analysis
    await storage.recordBehavioralEvent(event);
    
    // Trigger real-time analysis for immediate detection
    analyzeRecentBehavior(event.userId);
  } catch (error) {
    console.error('Error tracking behavioral event:', error);
  }
}

/**
 * Analyze recent behavior for a specific user
 */
export async function analyzeRecentBehavior(userId: number): Promise<{ riskScore: number, anomalies: string[] }> {
  // Get user's baseline
  const baseline = await getUserBaseline(userId);
  if (!baseline) {
    // Not enough data to analyze
    return { riskScore: 0, anomalies: [] };
  }
  
  // Get recent events for this user
  const userEvents = recentEvents.filter(e => e.userId === userId);
  if (userEvents.length === 0) {
    return { riskScore: 0, anomalies: [] };
  }
  
  const anomalies: string[] = [];
  let riskScore = 0;
  
  // Check for login from unusual IP
  const recentIps = new Set(userEvents.map(e => e.ipAddress));
  const unusualIps = Array.from(recentIps).filter(ip => !baseline.typicalIpAddresses.includes(ip));
  if (unusualIps.length > 0) {
    anomalies.push(`Login from unusual IP address(es): ${unusualIps.join(', ')}`);
    riskScore += 25 * unusualIps.length;
  }
  
  // Check for login at unusual time
  const recentLogins = userEvents.filter(e => e.eventType === 'LOGIN_SUCCESS');
  for (const login of recentLogins) {
    const loginHour = login.timestamp.getHours();
    if (!baseline.typicalLoginTimes.includes(loginHour)) {
      anomalies.push(`Login at unusual hour: ${loginHour}:00`);
      riskScore += 15;
    }
  }
  
  // Check for unusual user agent
  const recentUserAgents = new Set(userEvents.map(e => e.userAgent));
  const unusualAgents = Array.from(recentUserAgents).filter(agent => !baseline.typicalUserAgents.includes(agent));
  if (unusualAgents.length > 0) {
    anomalies.push(`Unusual user agent detected: ${unusualAgents.join(', ')}`);
    riskScore += 20 * unusualAgents.length;
  }
  
  // Check for rapid actions (more than baseline)
  const sessionEvents = userEvents.filter(e => e.sessionId === userEvents[0].sessionId);
  if (sessionEvents.length > baseline.avgActionsPerSession * 2) {
    anomalies.push(`Unusual number of actions in session: ${sessionEvents.length} vs avg ${baseline.avgActionsPerSession}`);
    riskScore += 10;
  }
  
  // Check for sensitive data access
  const sensitiveAccess = userEvents.filter(e => e.eventType === 'ACCESS_SENSITIVE_DATA');
  if (sensitiveAccess.length > 3) {
    anomalies.push(`Multiple sensitive data accesses: ${sensitiveAccess.length}`);
    riskScore += 30;
  }
  
  // Add threat weight if user has recent login failures
  const loginFailures = userEvents.filter(e => e.eventType === 'LOGIN_FAILURE');
  if (loginFailures.length > 2) {
    anomalies.push(`Multiple login failures: ${loginFailures.length}`);
    riskScore += 25;
  }
  
  // Cap the risk score at 100
  riskScore = Math.min(100, riskScore);
  
  // If risk score is significant, record a security threat
  if (riskScore > 50) {
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress: userEvents[0].ipAddress,
      threatType: 'BEHAVIORAL_ANOMALY',
      threatScore: riskScore,
      patternAnalysis: `Behavioral anomalies detected: ${anomalies.join('; ')}`,
      userId: userId,
      timestamp: new Date()
    });
  }
  
  return { riskScore, anomalies };
}

/**
 * Get or calculate baseline for a user
 */
export async function getUserBaseline(userId: number): Promise<UserBaseline | null> {
  // Check if we have a cached baseline
  if (userBaselines.has(userId)) {
    const baseline = userBaselines.get(userId);
    
    // If baseline exists and is fresh enough, return it
    if (baseline) {
      const fourHoursAgo = new Date();
      fourHoursAgo.setHours(fourHoursAgo.getHours() - 4);
      
      if (baseline.lastCalculated > fourHoursAgo) {
        return baseline;
      }
    }
  }
  
  // Calculate a new baseline
  try {
    // Get historical events from storage
    const historicalEvents = await storage.getBehavioralEvents(userId);
    
    if (historicalEvents.length < 20) {
      // Not enough data to establish reliable baseline
      return null;
    }
    
    // Calculate login time patterns
    const loginEvents = historicalEvents.filter(e => e.eventType === 'LOGIN_SUCCESS');
    const loginHours = loginEvents.map(e => new Date(e.timestamp).getHours());
    const loginTimeCounts = new Map<number, number>();
    
    loginHours.forEach(hour => {
      loginTimeCounts.set(hour, (loginTimeCounts.get(hour) || 0) + 1);
    });
    
    // Find typical login hours (hours that represent at least 10% of logins)
    const typicalLoginTimes = Array.from(loginTimeCounts.entries())
      .filter(([_, count]) => count >= loginEvents.length * 0.1)
      .map(([hour, _]) => hour);
    
    // Calculate typical IP addresses
    const ipCounts = new Map<string, number>();
    historicalEvents.forEach(e => {
      ipCounts.set(e.ipAddress, (ipCounts.get(e.ipAddress) || 0) + 1);
    });
    
    // IPs that account for at least 5% of activities
    const typicalIpAddresses = Array.from(ipCounts.entries())
      .filter(([_, count]) => count >= historicalEvents.length * 0.05)
      .map(([ip, _]) => ip);
    
    // Calculate typical user agents
    const agentCounts = new Map<string, number>();
    historicalEvents.forEach(e => {
      agentCounts.set(e.userAgent, (agentCounts.get(e.userAgent) || 0) + 1);
    });
    
    const typicalUserAgents = Array.from(agentCounts.entries())
      .filter(([_, count]) => count >= historicalEvents.length * 0.05)
      .map(([agent, _]) => agent);
    
    // Calculate average session duration
    // We'll define a session as events with the same session ID
    const sessions = new Map<string, BehavioralEvent[]>();
    historicalEvents.forEach(event => {
      if (!event.sessionId) return;
      
      if (!sessions.has(event.sessionId)) {
        sessions.set(event.sessionId, []);
      }
      
      const sessionEvents = sessions.get(event.sessionId);
      if (sessionEvents) {
        sessionEvents.push(event);
      }
    });
    
    // Calculate average session duration and actions per session
    let totalDuration = 0;
    let totalActions = 0;
    
    sessions.forEach(events => {
      // Sort events by timestamp
      events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      
      if (events.length > 1) {
        const sessionStart = new Date(events[0].timestamp).getTime();
        const sessionEnd = new Date(events[events.length - 1].timestamp).getTime();
        totalDuration += (sessionEnd - sessionStart) / 1000 / 60; // in minutes
      }
      
      totalActions += events.length;
    });
    
    const avgSessionDuration = sessions.size > 0 ? totalDuration / sessions.size : 0;
    const avgActionsPerSession = sessions.size > 0 ? totalActions / sessions.size : 0;
    
    // Create and store the baseline
    const baseline: UserBaseline = {
      userId,
      typicalLoginTimes,
      typicalIpAddresses,
      typicalUserAgents,
      avgSessionDuration,
      avgActionsPerSession,
      lastCalculated: new Date()
    };
    
    userBaselines.set(userId, baseline);
    return baseline;
  } catch (error) {
    console.error('Error calculating user baseline:', error);
    return null;
  }
}

/**
 * Check if the current behavior represents a significant risk
 */
export async function checkUserBehaviorRisk(
  userId: number, 
  ipAddress: string, 
  userAgent: string
): Promise<{ riskLevel: 'low' | 'medium' | 'high' | 'critical', score: number }> {
  try {
    const analysis = await analyzeRecentBehavior(userId);
    
    if (analysis.riskScore < 30) {
      return { riskLevel: 'low', score: analysis.riskScore };
    } else if (analysis.riskScore < 50) {
      return { riskLevel: 'medium', score: analysis.riskScore };
    } else if (analysis.riskScore < 70) {
      return { riskLevel: 'high', score: analysis.riskScore };
    } else {
      return { riskLevel: 'critical', score: analysis.riskScore };
    }
  } catch (error) {
    console.error('Error checking user behavior risk:', error);
    return { riskLevel: 'low', score: 0 };
  }
}

/**
 * Generate a behavior analysis report for a specific user
 */
export async function generateUserBehaviorReport(userId: number): Promise<{
  riskScore: number;
  anomalies: string[];
  baseline: UserBaseline | null;
  recentActivitySummary: Record<string, number>;
}> {
  try {
    const analysis = await analyzeRecentBehavior(userId);
    const baseline = await getUserBaseline(userId);
    
    // Get a summary of recent activity by event type
    const userEvents = recentEvents.filter(e => e.userId === userId);
    const activitySummary: Record<string, number> = {};
    
    userEvents.forEach(event => {
      activitySummary[event.eventType] = (activitySummary[event.eventType] || 0) + 1;
    });
    
    return {
      riskScore: analysis.riskScore,
      anomalies: analysis.anomalies,
      baseline,
      recentActivitySummary: activitySummary
    };
  } catch (error) {
    console.error('Error generating user behavior report:', error);
    throw error;
  }
}

// Export the public API
/**
 * Process behavioral data from client requests for real-time analysis
 * This is used by the advanced security integration to detect suspicious behavior
 */
export async function processBehavioralData(req: any, behaviorData: any): Promise<any> {
  try {
    if (!behaviorData || !req.user || !req.user.id) {
      return { riskLevel: 'unknown', score: 0 };
    }
    
    // Track the behavioral event for later analysis
    await trackBehavioralEvent({
      userId: req.user.id,
      eventType: behaviorData.eventType || 'PAGE_NAVIGATION',
      timestamp: new Date(),
      details: behaviorData.details || {},
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '0.0.0.0',
      userAgent: req.headers['user-agent'] || 'unknown',
      sessionId: req.sessionID
    });
    
    // Check for immediate risk based on this behavior
    const riskAssessment = await checkUserBehaviorRisk(
      req.user.id,
      req.ip || req.headers['x-forwarded-for'] || '0.0.0.0',
      req.headers['user-agent'] || 'unknown'
    );
    
    return {
      userId: req.user.id,
      timestamp: new Date(),
      riskLevel: riskAssessment.riskLevel,
      score: riskAssessment.score,
      eventType: behaviorData.eventType || 'PAGE_NAVIGATION'
    };
  } catch (error) {
    console.error('Error processing behavioral data:', error);
    return { riskLevel: 'error', score: 0 };
  }
}

export const BehavioralAnalysisService = {
  trackBehavioralEvent,
  analyzeRecentBehavior,
  getUserBaseline,
  checkUserBehaviorRisk,
  generateUserBehaviorReport,
  processBehavioralData
};

export default BehavioralAnalysisService;

/**
 * Creates the necessary database tables for behavioral analysis
 * This function is called during system initialization
 */
export async function createBehavioralAnalysisTables() {
  try {
    // Create behavioral_events table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS behavioral_events (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        event_type VARCHAR(50) NOT NULL,
        timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
        details JSONB,
        ip_address VARCHAR(45) NOT NULL,
        user_agent TEXT,
        session_id VARCHAR(100)
      )
    `);
    
    // Create user_baselines table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_baselines (
        user_id INTEGER PRIMARY KEY,
        typical_login_times INTEGER[],
        typical_ip_addresses TEXT[],
        typical_user_agents TEXT[],
        avg_session_duration FLOAT,
        avg_actions_per_session FLOAT,
        last_calculated TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
    
    console.log('Behavioral analysis tables created successfully');
    return true;
  } catch (error) {
    console.error('Error creating behavioral analysis tables:', error);
    return false;
  }
}