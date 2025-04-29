/**
 * Behavioral Analysis Module
 * 
 * This module provides advanced behavioral analysis and anomaly detection
 * to identify suspicious user behavior patterns that may indicate attacks
 * even when the attacker is using techniques to mask their identity like VPNs.
 */

import { Request } from 'express';
import { db } from './db';
import { sql } from 'drizzle-orm';
import { SecurityMonitorService } from './securityMonitorService';

interface KeystrokePattern {
  avgDelay: number;
  variance: number;
  rhythm: number[];
  irregularity: number;
}

interface MousePattern {
  speed: number;
  acceleration: number;
  straightLineRatio: number;
  hoverDurations: number[];
  clickPrecision: number;
}

interface NavigationPattern {
  paths: string[];
  commonTransitions: Record<string, string[]>;
  averageDwellTime: Record<string, number>;
  entryPoints: string[];
  exitPoints: string[];
}

interface BehavioralProfile {
  id?: number;
  userId?: number;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
  keystrokePatterns?: KeystrokePattern;
  mousePatterns?: MousePattern;
  navigationPatterns?: NavigationPattern;
  formFillingSpeedAvg?: number;
  interactionGaps?: number[];
  anomalyScore: number;
  behavioralHash: string;
}

// Timeline of user activity for anomaly detection
interface ActivityTimeline {
  sessionId: string;
  events: Array<{
    type: string;
    timestamp: number;
    path: string;
    metadata?: any;
  }>;
}

// Map of active user sessions to their activity timelines
const activeSessions: Map<string, ActivityTimeline> = new Map();

/**
 * Record a user interaction event
 */
export function recordUserActivity(
  sessionId: string, 
  type: string, 
  path: string, 
  metadata?: any
): void {
  let timeline = activeSessions.get(sessionId);
  
  if (!timeline) {
    timeline = {
      sessionId,
      events: []
    };
    activeSessions.set(sessionId, timeline);
  }
  
  timeline.events.push({
    type,
    timestamp: Date.now(),
    path,
    metadata
  });
  
  // Clean up old events (only keep last 100)
  if (timeline.events.length > 100) {
    timeline.events = timeline.events.slice(-100);
  }
}

/**
 * Process client-side behavioral data and store behavior profile
 */
export async function processBehavioralData(
  req: Request,
  clientData: any
): Promise<BehavioralProfile> {
  const sessionId = req.session?.id || 'unknown';
  const userId = req.session?.userId;
  const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';
  
  // Extract keyboard patterns if available
  const keystrokePatterns = clientData.keyboardData ? {
    avgDelay: calculateAverageDelay(clientData.keyboardData.intervals),
    variance: calculateVariance(clientData.keyboardData.intervals),
    rhythm: clientData.keyboardData.rhythm || [],
    irregularity: clientData.keyboardData.irregularity || 0
  } : undefined;
  
  // Extract mouse patterns if available
  const mousePatterns = clientData.mouseData ? {
    speed: clientData.mouseData.averageSpeed || 0,
    acceleration: clientData.mouseData.acceleration || 0,
    straightLineRatio: clientData.mouseData.straightLineRatio || 0,
    hoverDurations: clientData.mouseData.hoverDurations || [],
    clickPrecision: clientData.mouseData.clickPrecision || 0
  } : undefined;
  
  // Extract navigation patterns
  const navigationEvents = clientData.navigationHistory || [];
  const navigationPatterns = {
    paths: navigationEvents.map((event: any) => event.url),
    commonTransitions: extractCommonTransitions(navigationEvents),
    averageDwellTime: calculateAverageDwellTimes(navigationEvents),
    entryPoints: [navigationEvents[0]?.url].filter(Boolean),
    exitPoints: [navigationEvents[navigationEvents.length - 1]?.url].filter(Boolean)
  };
  
  // Calculate form filling speed
  const formFillingSpeedAvg = clientData.formFillingSpeed || 0;
  
  // Calculate interaction gaps
  const interactionGaps = calculateInteractionGaps(clientData.interactionTimestamps || []);
  
  // Calculate an anomaly score based on all these patterns
  const anomalyScore = calculateAnomalyScore({
    keystrokePatterns,
    mousePatterns,
    navigationPatterns,
    formFillingSpeedAvg,
    interactionGaps
  });
  
  // Generate a behavioral hash for identifying similar behavior
  const behavioralHash = generateBehavioralHash(
    userAgent, 
    keystrokePatterns, 
    mousePatterns, 
    navigationPatterns
  );
  
  // Create the behavior profile
  const profile: BehavioralProfile = {
    userId,
    sessionId,
    ipAddress,
    userAgent,
    timestamp: new Date().toISOString(),
    keystrokePatterns,
    mousePatterns,
    navigationPatterns,
    formFillingSpeedAvg,
    interactionGaps,
    anomalyScore,
    behavioralHash
  };
  
  // Store the profile
  await storeBehavioralProfile(profile);
  
  // If anomaly score is high, alert security
  if (anomalyScore > 70) {
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress,
      userAgent,
      timestamp: new Date().toISOString(),
      threatType: 'BEHAVIORAL_ANOMALY',
      confidence: anomalyScore / 100,
      details: `Abnormal user behavior detected (score: ${anomalyScore}/100)`,
      recommendations: [
        'Review session activity for suspicious patterns',
        'Consider implementing additional authentication checks',
        'Compare with previous behavior patterns from this user'
      ],
      metadata: {
        behavioralHash,
        anomalyScore,
        navigationPatterns: navigationPatterns.paths.length,
        userId
      }
    });
  }
  
  return profile;
}

/**
 * Calculate average delay between keystrokes
 */
function calculateAverageDelay(intervals: number[]): number {
  if (!intervals || intervals.length === 0) return 0;
  return intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
}

/**
 * Calculate variance in keystroke timings
 */
function calculateVariance(intervals: number[]): number {
  if (!intervals || intervals.length < 2) return 0;
  const avg = calculateAverageDelay(intervals);
  const squareDiffs = intervals.map(val => Math.pow(val - avg, 2));
  return squareDiffs.reduce((sum, val) => sum + val, 0) / intervals.length;
}

/**
 * Extract common page-to-page transitions
 */
function extractCommonTransitions(navigationEvents: any[]): Record<string, string[]> {
  if (!navigationEvents || navigationEvents.length < 2) return {};
  
  const transitions: Record<string, string[]> = {};
  
  for (let i = 0; i < navigationEvents.length - 1; i++) {
    const from = navigationEvents[i].url;
    const to = navigationEvents[i + 1].url;
    
    if (!transitions[from]) {
      transitions[from] = [];
    }
    
    transitions[from].push(to);
  }
  
  return transitions;
}

/**
 * Calculate average time spent on each page
 */
function calculateAverageDwellTimes(navigationEvents: any[]): Record<string, number> {
  if (!navigationEvents || navigationEvents.length < 2) return {};
  
  const dwellTimes: Record<string, number[]> = {};
  
  for (let i = 0; i < navigationEvents.length - 1; i++) {
    const url = navigationEvents[i].url;
    const startTime = navigationEvents[i].timestamp;
    const endTime = navigationEvents[i + 1].timestamp;
    const duration = endTime - startTime;
    
    if (!dwellTimes[url]) {
      dwellTimes[url] = [];
    }
    
    dwellTimes[url].push(duration);
  }
  
  // Calculate averages
  const averages: Record<string, number> = {};
  
  for (const [url, times] of Object.entries(dwellTimes)) {
    averages[url] = times.reduce((sum, time) => sum + time, 0) / times.length;
  }
  
  return averages;
}

/**
 * Calculate gaps between user interactions
 */
function calculateInteractionGaps(timestamps: number[]): number[] {
  if (!timestamps || timestamps.length < 2) return [];
  
  const gaps: number[] = [];
  
  for (let i = 1; i < timestamps.length; i++) {
    gaps.push(timestamps[i] - timestamps[i - 1]);
  }
  
  return gaps;
}

/**
 * Calculate an anomaly score based on behavioral patterns
 */
function calculateAnomalyScore(data: {
  keystrokePatterns?: KeystrokePattern;
  mousePatterns?: MousePattern;
  navigationPatterns?: NavigationPattern;
  formFillingSpeedAvg?: number;
  interactionGaps?: number[];
}): number {
  let score = 0;
  let factorCount = 0;
  
  // Keyboard patterns
  if (data.keystrokePatterns) {
    factorCount++;
    
    // Super-human typing speed
    if (data.keystrokePatterns.avgDelay < 50) {
      score += 30;
    }
    
    // Highly consistent typing (bot-like)
    if (data.keystrokePatterns.variance < 10) {
      score += 25;
    }
  }
  
  // Mouse patterns
  if (data.mousePatterns) {
    factorCount++;
    
    // Unusually straight mouse movements
    if (data.mousePatterns.straightLineRatio > 0.9) {
      score += 25;
    }
    
    // Very precise clicks
    if (data.mousePatterns.clickPrecision > 0.95) {
      score += 20;
    }
    
    // No hover behavior
    if (data.mousePatterns.hoverDurations.length === 0) {
      score += 15;
    }
  }
  
  // Navigation patterns
  if (data.navigationPatterns) {
    factorCount++;
    
    // Very few page views
    if (data.navigationPatterns.paths.length < 3) {
      score += 15;
    }
    
    // Unusual entry point
    const normalEntryPoints = ['/', '/login', '/home', '/index'];
    if (!data.navigationPatterns.entryPoints.some(entry => normalEntryPoints.includes(entry))) {
      score += 10;
    }
  }
  
  // Form filling speed
  if (data.formFillingSpeedAvg) {
    factorCount++;
    
    // Super-fast form filling
    if (data.formFillingSpeedAvg < 100) {
      score += 35;
    }
  }
  
  // Interaction gaps
  if (data.interactionGaps && data.interactionGaps.length > 0) {
    factorCount++;
    
    // Calculate consistency of interaction gaps
    const avgGap = data.interactionGaps.reduce((sum, gap) => sum + gap, 0) / data.interactionGaps.length;
    const gapVariance = data.interactionGaps.reduce((sum, gap) => sum + Math.pow(gap - avgGap, 2), 0) / data.interactionGaps.length;
    
    // Too consistent timing between interactions
    if (gapVariance < 1000) { // Less than 1 second variance
      score += 30;
    }
  }
  
  // If we have no data, return a neutral score
  if (factorCount === 0) {
    return 50;
  }
  
  // Scale the score based on how many factors we evaluated
  const scaledScore = score / factorCount;
  
  // Cap at 100
  return Math.min(100, Math.max(0, scaledScore));
}

/**
 * Generate a hash to identify similar behavioral patterns
 */
function generateBehavioralHash(
  userAgent: string,
  keystrokePatterns?: KeystrokePattern,
  mousePatterns?: MousePattern,
  navigationPatterns?: NavigationPattern
): string {
  // Simplified hash generation - in a real implementation, this would be more sophisticated
  const components = [
    userAgent,
    keystrokePatterns ? Math.round(keystrokePatterns.avgDelay) : 'NA',
    keystrokePatterns ? Math.round(keystrokePatterns.variance) : 'NA',
    mousePatterns ? Math.round(mousePatterns.speed) : 'NA',
    mousePatterns ? Math.round(mousePatterns.straightLineRatio * 100) : 'NA',
    navigationPatterns ? navigationPatterns.paths.length : 'NA'
  ];
  
  // Simple hash function
  const componentString = components.join('|');
  let hash = 0;
  
  for (let i = 0; i < componentString.length; i++) {
    const char = componentString.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32bit integer
  }
  
  return hash.toString(16);
}

/**
 * Store a behavioral profile in the database
 */
async function storeBehavioralProfile(profile: BehavioralProfile): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO behavioral_profiles (
        user_id, 
        session_id, 
        ip_address, 
        user_agent, 
        timestamp, 
        keystroke_patterns, 
        mouse_patterns, 
        navigation_patterns, 
        form_filling_speed, 
        interaction_gaps, 
        anomaly_score, 
        behavioral_hash
      ) VALUES (
        ${profile.userId || null},
        ${profile.sessionId},
        ${profile.ipAddress},
        ${profile.userAgent},
        ${profile.timestamp},
        ${JSON.stringify(profile.keystrokePatterns)},
        ${JSON.stringify(profile.mousePatterns)},
        ${JSON.stringify(profile.navigationPatterns)},
        ${profile.formFillingSpeedAvg || null},
        ${JSON.stringify(profile.interactionGaps)},
        ${profile.anomalyScore},
        ${profile.behavioralHash}
      )
    `);
    
    console.log(`Stored behavioral profile for session ${profile.sessionId} with anomaly score ${profile.anomalyScore}`);
  } catch (error) {
    console.error('Error storing behavioral profile:', error);
  }
}

/**
 * Compare current behavior with historical behavior
 */
export async function compareWithHistoricalBehavior(
  userId: number, 
  currentProfile: BehavioralProfile
): Promise<number> {
  try {
    // Get historical profiles for this user
    const result = await db.execute(sql`
      SELECT * FROM behavioral_profiles 
      WHERE user_id = ${userId} 
      ORDER BY timestamp DESC 
      LIMIT 10
    `);
    
    if (!result.rows || result.rows.length === 0) {
      return 50; // Neutral score if no history
    }
    
    let deviationScore = 0;
    const historicalProfiles = result.rows;
    
    // Compare keystroke patterns
    if (currentProfile.keystrokePatterns) {
      const historicalKeystrokePatterns = historicalProfiles
        .map(p => JSON.parse(p.keystroke_patterns || '{}'))
        .filter(p => Object.keys(p).length > 0);
      
      if (historicalKeystrokePatterns.length > 0) {
        const avgHistoricalDelay = historicalKeystrokePatterns
          .reduce((sum, p) => sum + p.avgDelay, 0) / historicalKeystrokePatterns.length;
        
        const delayDeviation = Math.abs(currentProfile.keystrokePatterns.avgDelay - avgHistoricalDelay) / avgHistoricalDelay;
        deviationScore += delayDeviation * 20; // Weight this factor
      }
    }
    
    // Compare behavioral hash
    const hashMatch = historicalProfiles.some(p => p.behavioral_hash === currentProfile.behavioralHash);
    if (!hashMatch) {
      deviationScore += 30;
    }
    
    // Compare navigation patterns
    if (currentProfile.navigationPatterns) {
      const historicalNavigationPatterns = historicalProfiles
        .map(p => JSON.parse(p.navigation_patterns || '{}'))
        .filter(p => Object.keys(p).length > 0);
      
      if (historicalNavigationPatterns.length > 0) {
        // Check if entry points match historical patterns
        const allHistoricalEntryPoints = new Set<string>();
        historicalNavigationPatterns.forEach(p => {
          p.entryPoints?.forEach((entry: string) => allHistoricalEntryPoints.add(entry));
        });
        
        const entryPointMatch = currentProfile.navigationPatterns.entryPoints
          .some(entry => allHistoricalEntryPoints.has(entry));
        
        if (!entryPointMatch) {
          deviationScore += 25;
        }
      }
    }
    
    // Cap at 100
    return Math.min(100, deviationScore);
  } catch (error) {
    console.error('Error comparing with historical behavior:', error);
    return 50; // Neutral score on error
  }
}

/**
 * Create necessary database tables for behavioral analysis
 */
export async function createBehavioralAnalysisTables(): Promise<void> {
  try {
    // Create behavioral_profiles table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS behavioral_profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
        session_id TEXT NOT NULL,
        ip_address TEXT NOT NULL,
        user_agent TEXT NOT NULL,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        keystroke_patterns JSONB,
        mouse_patterns JSONB,
        navigation_patterns JSONB,
        form_filling_speed FLOAT,
        interaction_gaps JSONB,
        anomaly_score INTEGER NOT NULL,
        behavioral_hash TEXT NOT NULL)
    `);
    
    console.log('Behavioral analysis tables created or verified');
  } catch (error) {
    console.error('Error creating behavioral analysis tables:', error);
  }
}

/**
 * Generate client-side behavior tracking code
 */
export function generateBehaviorTrackingCode(): string {
  return `
    (function() {
      // Initialize data structures
      const behaviorData = {
        keyboardData: {
          intervals: [],
          rhythm: [],
          pressReleaseTimes: {}
        },
        mouseData: {
          movements: [],
          clicks: [],
          hoverDurations: [],
          hoverElements: []
        },
        navigationHistory: [],
        formInteractions: [],
        interactionTimestamps: []
      };
      
      // Track keyboard dynamics
      document.addEventListener('keydown', function(e) {
        const timestamp = Date.now();
        const key = e.key;
        
        behaviorData.keyboardData.pressReleaseTimes[key] = { press: timestamp };
        behaviorData.interactionTimestamps.push(timestamp);
        
        // Record intervals between keystrokes
        if (behaviorData.lastKeyTimestamp) {
          const interval = timestamp - behaviorData.lastKeyTimestamp;
          behaviorData.keyboardData.intervals.push(interval);
        }
        behaviorData.lastKeyTimestamp = timestamp;
      });
      
      document.addEventListener('keyup', function(e) {
        const timestamp = Date.now();
        const key = e.key;
        
        if (behaviorData.keyboardData.pressReleaseTimes[key]) {
          const pressTime = behaviorData.keyboardData.pressReleaseTimes[key].press;
          const holdTime = timestamp - pressTime;
          behaviorData.keyboardData.rhythm.push(holdTime);
        }
      });
      
      // Track mouse movements and clicks
      let lastMouseX = 0;
      let lastMouseY = 0;
      let lastMouseTimestamp = 0;
      
      document.addEventListener('mousemove', function(e) {
        const timestamp = Date.now();
        const x = e.clientX;
        const y = e.clientY;
        
        if (lastMouseTimestamp > 0) {
          const dx = x - lastMouseX;
          const dy = y - lastMouseY;
          const timeDiff = timestamp - lastMouseTimestamp;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const speed = distance / timeDiff;
          
          behaviorData.mouseData.movements.push({
            x, y, timestamp, speed, distance
          });
          
          // If we have enough data points, calculate straight line ratio
          if (behaviorData.mouseData.movements.length >= 10) {
            calculateStraightLineRatio();
          }
        }
        
        lastMouseX = x;
        lastMouseY = y;
        lastMouseTimestamp = timestamp;
        behaviorData.interactionTimestamps.push(timestamp);
      });
      
      document.addEventListener('click', function(e) {
        const timestamp = Date.now();
        behaviorData.mouseData.clicks.push({
          x: e.clientX,
          y: e.clientY,
          timestamp,
          target: e.target?.tagName,
          targetId: e.target?.id,
          targetClass: e.target?.className
        });
        behaviorData.interactionTimestamps.push(timestamp);
      });
      
      // Track hovering behavior
      let hoverStartTime = 0;
      let hoveredElement = null;
      
      document.addEventListener('mouseover', function(e) {
        if (hoveredElement !== e.target) {
          hoverStartTime = Date.now();
          hoveredElement = e.target;
        }
      });
      
      document.addEventListener('mouseout', function(e) {
        if (hoveredElement === e.target && hoverStartTime > 0) {
          const hoverDuration = Date.now() - hoverStartTime;
          behaviorData.mouseData.hoverDurations.push(hoverDuration);
          behaviorData.mouseData.hoverElements.push({
            element: e.target?.tagName,
            id: e.target?.id,
            className: e.target?.className,
            duration: hoverDuration
          });
          hoverStartTime = 0;
          hoveredElement = null;
        }
      });
      
      // Track navigation
      function recordNavigation() {
        behaviorData.navigationHistory.push({
          url: window.location.href,
          timestamp: Date.now()
        });
      }
      
      // Record initial page
      recordNavigation();
      
      // Record navigation changes
      window.addEventListener('popstate', recordNavigation);
      
      // Track form interactions
      const formElements = document.querySelectorAll('input, textarea, select');
      formElements.forEach(element => {
        let interactionStartTime = 0;
        
        element.addEventListener('focus', function() {
          interactionStartTime = Date.now();
        });
        
        element.addEventListener('blur', function() {
          if (interactionStartTime > 0) {
            const duration = Date.now() - interactionStartTime;
            const value = element.value;
            
            behaviorData.formInteractions.push({
              element: element.tagName,
              type: element.type,
              id: element.id,
              name: element.name,
              duration,
              valueLength: value ? value.length : 0,
              timestamp: Date.now()
            });
            
            // Calculate form filling speed (chars per second)
            if (value && duration > 0) {
              const speed = (value.length * 1000) / duration;
              if (!behaviorData.formFillingSpeed) {
                behaviorData.formFillingSpeed = [];
              }
              behaviorData.formFillingSpeed.push(speed);
            }
            
            interactionStartTime = 0;
          }
        });
      });
      
      // Calculate straight line ratio for mouse movements
      function calculateStraightLineRatio() {
        const movements = behaviorData.mouseData.movements;
        if (movements.length < 3) return;
        
        let straightSegments = 0;
        let totalSegments = 0;
        
        for (let i = 2; i < movements.length; i++) {
          const p1 = { x: movements[i-2].x, y: movements[i-2].y };
          const p2 = { x: movements[i-1].x, y: movements[i-1].y };
          const p3 = { x: movements[i].x, y: movements[i].y };
          
          // Calculate if these three points are roughly in a straight line
          const d1 = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
          const d2 = Math.sqrt(Math.pow(p3.x - p2.x, 2) + Math.pow(p3.y - p2.y, 2));
          const d3 = Math.sqrt(Math.pow(p3.x - p1.x, 2) + Math.pow(p3.y - p1.y, 2));
          
          // If d1 + d2 is very close to d3, the points are nearly collinear
          const ratio = Math.abs((d1 + d2) / d3 - 1);
          if (ratio < 0.1) straightSegments++;
          
          totalSegments++;
        }
        
        behaviorData.mouseData.straightLineRatio = straightSegments / totalSegments;
      }
      
      // Send data to server every 10 seconds or when page is about to unload
      function sendBehaviorData() {
        // Add average form filling speed if available
        if (behaviorData.formFillingSpeed && behaviorData.formFillingSpeed.length > 0) {
          behaviorData.formFillingSpeedAvg = behaviorData.formFillingSpeed.reduce((a, b) => a + b, 0) / behaviorData.formFillingSpeed.length;
        }
        
        // Calculate click precision (if we have enough data)
        if (behaviorData.mouseData.clicks.length > 0 && behaviorData.mouseData.movements.length > 0) {
          let totalPrecision = 0;
          let precisionCount = 0;
          
          behaviorData.mouseData.clicks.forEach(click => {
            // Find the closest mouse movement before this click
            let closestMovement = null;
            let smallestTimeDiff = Infinity;
            
            behaviorData.mouseData.movements.forEach(movement => {
              if (movement.timestamp < click.timestamp) {
                const timeDiff = click.timestamp - movement.timestamp;
                if (timeDiff < smallestTimeDiff) {
                  smallestTimeDiff = timeDiff;
                  closestMovement = movement;
                }
              }
            });
            
            if (closestMovement && smallestTimeDiff < 500) { // Only count if movement was within 500ms
              const distance = Math.sqrt(
                Math.pow(click.x - closestMovement.x, 2) + 
                Math.pow(click.y - closestMovement.y, 2)
              );
              
              // Normalize to a 0-1 scale where 1 is perfect precision
              const precision = Math.max(0, 1 - (distance / 100));
              totalPrecision += precision;
              precisionCount++;
            }
          });
          
          if (precisionCount > 0) {
            behaviorData.mouseData.clickPrecision = totalPrecision / precisionCount;
          }
        }
        
        // Send to server
        fetch('/api/security/behavior', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
          },
          body: JSON.stringify(behaviorData),
          credentials: 'include'
        }).catch(console.error);
        
        // Reset data that can get too large
        behaviorData.mouseData.movements = [];
        behaviorData.keyboardData.intervals = [];
        behaviorData.keyboardData.rhythm = [];
      }
      
      // Send data periodically
      setInterval(sendBehaviorData, 10000);
      
      // Send data when page unloads
      window.addEventListener('beforeunload', sendBehaviorData);
    })();
  `;
}
