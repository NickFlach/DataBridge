/**
 * Contextual Analysis Module
 * 
 * This module provides advanced contextual analysis to identify and prevent
 * sophisticated attacks by examining geographic, temporal, and device consistency.
 */

import { Request } from 'express';
import { db } from './db';
import { sql } from 'drizzle-orm';
import { SecurityMonitorService } from './securityMonitorService';

interface GeoData {
  country?: string;
  region?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  asn?: string;
  organization?: string;
}

interface DeviceData {
  userAgent: string;
  platform?: string;
  browser?: string;
  browserVersion?: string;
  os?: string;
  osVersion?: string;
  device?: string;
  deviceType?: string;
  deviceVendor?: string;
}

interface AccessPattern {
  timeOfDay: Array<number>; // hours 0-23
  dayOfWeek: Array<number>; // days 0-6 (Sunday-Saturday)
  averageSessionDuration: number;
  sessionCount: number;
  successRate: number;
}

interface ContextualProfile {
  id?: number;
  userId?: number;
  sessionId: string;
  ipAddress: string;
  timestamp: string;
  geoData?: GeoData;
  deviceData: DeviceData;
  accessPatterns?: AccessPattern;
  anomalyScore: number;
  lastActivity?: string;
  notes: string[];
}

// Dynamic threshold for travel speed
const MAX_TRAVEL_SPEED_KMH = 1000; // km/h, faster than commercial flights is suspicious

/**
 * Parse user agent string to extract device information
 */
function parseUserAgent(userAgent: string): DeviceData {
  let browser = 'unknown';
  let browserVersion = 'unknown';
  let os = 'unknown';
  let osVersion = 'unknown';
  let device = 'unknown';
  let deviceType = 'unknown';
  let platform = 'unknown';
  
  // Basic browser detection
  if (userAgent.includes('Firefox/')) {
    browser = 'Firefox';
    const match = userAgent.match(/Firefox\/(\d+\.\d+)/);
    browserVersion = match ? match[1] : 'unknown';
  } else if (userAgent.includes('Chrome/') && !userAgent.includes('Edg/')) {
    browser = 'Chrome';
    const match = userAgent.match(/Chrome\/(\d+\.\d+)/);
    browserVersion = match ? match[1] : 'unknown';
  } else if (userAgent.includes('Safari/') && !userAgent.includes('Chrome/')) {
    browser = 'Safari';
    const match = userAgent.match(/Version\/(\d+\.\d+)/);
    browserVersion = match ? match[1] : 'unknown';
  } else if (userAgent.includes('Edg/')) {
    browser = 'Edge';
    const match = userAgent.match(/Edg\/(\d+\.\d+)/);
    browserVersion = match ? match[1] : 'unknown';
  } else if (userAgent.includes('MSIE') || userAgent.includes('Trident/')) {
    browser = 'Internet Explorer';
    const match = userAgent.match(/MSIE (\d+\.\d+)/);
    browserVersion = match ? match[1] : 'unknown';
  }
  
  // OS detection
  if (userAgent.includes('Windows')) {
    os = 'Windows';
    if (userAgent.includes('Windows NT 10.0')) osVersion = '10';
    else if (userAgent.includes('Windows NT 6.3')) osVersion = '8.1';
    else if (userAgent.includes('Windows NT 6.2')) osVersion = '8';
    else if (userAgent.includes('Windows NT 6.1')) osVersion = '7';
    platform = 'desktop';
  } else if (userAgent.includes('Macintosh')) {
    os = 'macOS';
    const match = userAgent.match(/Mac OS X (\d+[._]\d+)/);
    osVersion = match ? match[1].replace('_', '.') : 'unknown';
    platform = 'desktop';
  } else if (userAgent.includes('Linux') && !userAgent.includes('Android')) {
    os = 'Linux';
    platform = 'desktop';
  } else if (userAgent.includes('Android')) {
    os = 'Android';
    const match = userAgent.match(/Android (\d+\.\d+)/);
    osVersion = match ? match[1] : 'unknown';
    platform = 'mobile';
    deviceType = 'smartphone';
    
    // Extract device vendor
    const vendorMatch = userAgent.match(/\((.+?)\)/);
    if (vendorMatch && vendorMatch[1].includes('Android')) {
      const parts = vendorMatch[1].split(';');
      if (parts.length > 2) {
        device = parts[2].trim();
      }
    }
  } else if (userAgent.includes('iPhone') || userAgent.includes('iPad') || userAgent.includes('iPod')) {
    os = 'iOS';
    const match = userAgent.match(/OS (\d+_\d+)/);
    osVersion = match ? match[1].replace('_', '.') : 'unknown';
    platform = 'mobile';
    
    if (userAgent.includes('iPhone')) {
      deviceType = 'smartphone';
      device = 'iPhone';
    } else if (userAgent.includes('iPad')) {
      deviceType = 'tablet';
      device = 'iPad';
    } else if (userAgent.includes('iPod')) {
      deviceType = 'media';
      device = 'iPod';
    }
  }
  
  // Bot detection
  if (userAgent.includes('bot') || 
      userAgent.includes('crawler') || 
      userAgent.includes('spider') || 
      userAgent.includes('Googlebot') ||
      userAgent.includes('Bingbot')) {
    browser = 'bot';
    device = 'bot';
    deviceType = 'bot';
    platform = 'bot';
  }
  
  return {
    userAgent,
    platform,
    browser,
    browserVersion,
    os,
    osVersion,
    device,
    deviceType
  };
}

/**
 * Get geolocation data for an IP address
 * 
 * In a real implementation, this would call a geolocation service API.
 * For this implementation, we'll use a simplified approach.
 */
async function getGeoLocationData(ipAddress: string): Promise<GeoData | null> {
  // For localhost or internal IPs, return null
  if (ipAddress === 'localhost' || 
      ipAddress === '127.0.0.1' || 
      ipAddress.startsWith('192.168.') || 
      ipAddress.startsWith('10.') || 
      ipAddress === 'unknown') {
    return null;
  }
  
  // Mock implementation - in a real system, this would call a geolocation API
  // like MaxMind's GeoIP, IPinfo.io, IPstack, etc.
  // For demo purposes, we'll return a static result
  
  return {
    country: 'United States',
    region: 'California',
    city: 'San Francisco',
    latitude: 37.7749,
    longitude: -122.4194,
    accuracy: 100, // meters
    asn: 'AS13335',
    organization: 'Cloudflare, Inc.'
  };
}

/**
 * Calculate the distance between two geographic coordinates in kilometers
 * using the Haversine formula
 */
function calculateDistance(
  lat1: number, 
  lon1: number, 
  lat2: number, 
  lon2: number
): number {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  
  return distance;
}

/**
 * Detect impossible travel scenarios
 */
async function detectImpossibleTravel(
  userId: number, 
  ipAddress: string, 
  geoData: GeoData
): Promise<{ impossible: boolean, details: string | null }> {
  try {
    // Get the most recent login for this user from a different IP
    const result = await db.execute(sql`
      SELECT cp.*, jsonb_extract_path_text(cp.geo_data, 'latitude') as lat, 
             jsonb_extract_path_text(cp.geo_data, 'longitude') as lng
      FROM contextual_profiles cp
      WHERE cp.user_id = ${userId}
        AND cp.ip_address != ${ipAddress}
        AND cp.geo_data IS NOT NULL
      ORDER BY cp.timestamp DESC
      LIMIT 1
    `);
    
    if (!result.rows || result.rows.length === 0 || !geoData?.latitude || !geoData?.longitude) {
      return { impossible: false, details: null };
    }
    
    const previousLogin = result.rows[0];
    const previousLat = parseFloat(previousLogin.lat);
    const previousLng = parseFloat(previousLogin.lng);
    
    if (isNaN(previousLat) || isNaN(previousLng)) {
      return { impossible: false, details: null };
    }
    
    // Calculate the distance between the two locations
    const distance = calculateDistance(
      geoData.latitude, 
      geoData.longitude, 
      previousLat, 
      previousLng
    );
    
    // Calculate the time difference in hours
    const previousTime = new Date(previousLogin.timestamp).getTime();
    const currentTime = new Date().getTime();
    const timeDiffHours = (currentTime - previousTime) / (1000 * 60 * 60);
    
    // Calculate the required speed in km/h
    const requiredSpeed = distance / timeDiffHours;
    
    // Check if the required speed is physically impossible
    if (requiredSpeed > MAX_TRAVEL_SPEED_KMH && timeDiffHours < 24) { // Only flag if within 24 hours
      return { 
        impossible: true, 
        details: `Impossible travel detected: ${Math.round(distance)}km in ${timeDiffHours.toFixed(2)} hours (${Math.round(requiredSpeed)}km/h)`
      };
    }
    
    return { impossible: false, details: null };
  } catch (error) {
    console.error('Error detecting impossible travel:', error);
    return { impossible: false, details: null };
  }
}

/**
 * Analyze time patterns for anomalies
 */
async function analyzeTimePatterns(
  userId: number
): Promise<{ anomalous: boolean, details: string | null }> {
  try {
    // Get historical access patterns for this user
    const result = await db.execute(sql`
      SELECT 
        jsonb_extract_path_text(access_patterns, 'timeOfDay') as time_of_day,
        jsonb_extract_path_text(access_patterns, 'dayOfWeek') as day_of_week
      FROM contextual_profiles
      WHERE user_id = ${userId}
        AND access_patterns IS NOT NULL
      ORDER BY timestamp DESC
      LIMIT 10
    `);
    
    if (!result.rows || result.rows.length < 3) {
      return { anomalous: false, details: null }; // Not enough data
    }
    
    // Parse the time patterns
    const timePatterns = result.rows.map(row => {
      let timeOfDay: number[] = [];
      let dayOfWeek: number[] = [];
      
      try {
        timeOfDay = JSON.parse(row.time_of_day || '[]');
        dayOfWeek = JSON.parse(row.day_of_week || '[]');
      } catch (e) {
        console.error('Error parsing time patterns:', e);
      }
      
      return { timeOfDay, dayOfWeek };
    });
    
    // Get the current hour and day
    const now = new Date();
    const currentHour = now.getHours();
    const currentDay = now.getDay();
    
    // Check if the current time matches historical patterns
    const hourMatches = timePatterns.some(pattern => 
      pattern.timeOfDay.includes(currentHour));
      
    const dayMatches = timePatterns.some(pattern => 
      pattern.dayOfWeek.includes(currentDay));
    
    if (!hourMatches && !dayMatches) {
      return { 
        anomalous: true, 
        details: `Unusual access time: Day(${currentDay}) Hour(${currentHour}) does not match historical patterns`
      };
    }
    
    return { anomalous: false, details: null };
  } catch (error) {
    console.error('Error analyzing time patterns:', error);
    return { anomalous: false, details: null };
  }
}

/**
 * Process and analyze the contextual factors of a request
 */
export async function analyzeRequestContext(
  req: Request,
  additionalData?: any
): Promise<ContextualProfile> {
  const sessionId = req.session?.id || 'unknown';
  const userId = req.session?.userId;
  const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';
  const timestamp = new Date().toISOString();
  
  // Parse device data from user agent
  const deviceData = parseUserAgent(userAgent);
  
  // Initialize anomaly score and notes
  let anomalyScore = 0;
  const notes: string[] = [];
  
  // Get geolocation data if available
  let geoData: GeoData | null = null;
  try {
    geoData = await getGeoLocationData(ipAddress);
  } catch (error) {
    console.error('Error getting geolocation data:', error);
  }
  
  // Check for impossible travel if we have geolocation data and user ID
  let impossibleTravel = { impossible: false, details: null };
  if (geoData && userId) {
    impossibleTravel = await detectImpossibleTravel(userId, ipAddress, geoData);
    
    if (impossibleTravel.impossible) {
      anomalyScore += 80; // High anomaly score for impossible travel
      notes.push(impossibleTravel.details!);
    }
  }
  
  // Check for time pattern anomalies
  let timeAnomaly = { anomalous: false, details: null };
  if (userId) {
    timeAnomaly = await analyzeTimePatterns(userId);
    
    if (timeAnomaly.anomalous) {
      anomalyScore += 30; // Medium anomaly score for time anomalies
      notes.push(timeAnomaly.details!);
    }
  }
  
  // Check for device consistency
  let deviceAnomaly = false;
  if (userId) {
    try {
      const result = await db.execute(sql`
        SELECT COUNT(*) as count
        FROM contextual_profiles
        WHERE user_id = ${userId}
          AND jsonb_extract_path_text(device_data, 'os') = ${deviceData.os}
          AND jsonb_extract_path_text(device_data, 'browser') = ${deviceData.browser}
        LIMIT 1
      `);
      
      // If we have no matches for the same device type, it's an anomaly
      if (result.rows && result.rows[0].count === '0') {
        anomalyScore += 40; // Medium-high anomaly score for device changes
        notes.push(`Unusual device: ${deviceData.os} + ${deviceData.browser} not seen before for this user`);
        deviceAnomaly = true;
      }
    } catch (error) {
      console.error('Error checking device consistency:', error);
    }
  }
  
  // Prepare access patterns data
  const accessPatterns: AccessPattern = {
    timeOfDay: [new Date().getHours()],
    dayOfWeek: [new Date().getDay()],
    averageSessionDuration: additionalData?.sessionDuration || 0,
    sessionCount: 1,
    successRate: 1.0
  };
  
  // Construct the contextual profile
  const profile: ContextualProfile = {
    userId,
    sessionId,
    ipAddress,
    timestamp,
    geoData: geoData || undefined,
    deviceData,
    accessPatterns,
    anomalyScore: Math.min(100, anomalyScore),
    lastActivity: timestamp,
    notes: notes.length ? notes : ['No anomalies detected']
  };
  
  // Store the profile
  await storeContextualProfile(profile);
  
  // Report high anomaly scores to security monitoring
  if (anomalyScore > 70) {
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress,
      userAgent,
      timestamp,
      threatType: 'CONTEXTUAL_ANOMALY',
      confidence: anomalyScore / 100,
      details: `High contextual anomaly score: ${anomalyScore}/100`,
      recommendations: [
        'Verify user identity through additional factors',
        'Monitor this session for suspicious activities',
        impossibleTravel.impossible ? 'Investigate potential account sharing or compromise' : null
      ].filter(Boolean) as string[],
      metadata: {
        anomalyScore,
        deviceData,
        geoData,
        notes
      }
    });
  }
  
  return profile;
}

/**
 * Store a contextual profile in the database
 */
async function storeContextualProfile(profile: ContextualProfile): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO contextual_profiles (
        user_id,
        session_id,
        ip_address,
        timestamp,
        geo_data,
        device_data,
        access_patterns,
        anomaly_score,
        last_activity,
        notes
      ) VALUES (
        ${profile.userId || null},
        ${profile.sessionId},
        ${profile.ipAddress},
        ${profile.timestamp},
        ${JSON.stringify(profile.geoData || null)},
        ${JSON.stringify(profile.deviceData)},
        ${JSON.stringify(profile.accessPatterns || null)},
        ${profile.anomalyScore},
        ${profile.lastActivity || profile.timestamp},
        ${JSON.stringify(profile.notes)}
      )
    `);
    
    console.log(`Stored contextual profile for ${profile.userId ? `user ${profile.userId}` : `session ${profile.sessionId}`} with anomaly score ${profile.anomalyScore}`);
  } catch (error) {
    console.error('Error storing contextual profile:', error);
  }
}

/**
 * Generate client-side code to track access patterns
 */
export function generateContextTrackingCode(): string {
  return `
    (function() {
      // Context tracking code
      window.ContextTracking = {
        // Record the start time of the session
        sessionStartTime: Date.now(),
        
        // Track page navigation for session duration calculation
        trackNavigation: function() {
          const sessionDuration = Date.now() - this.sessionStartTime;
          
          // Send session duration data to server
          fetch('/api/security/context', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
            },
            body: JSON.stringify({
              sessionDuration,
              location: window.location.href,
              referrer: document.referrer,
              screenSize: {
                width: window.screen.width,
                height: window.screen.height,
                availWidth: window.screen.availWidth,
                availHeight: window.screen.availHeight,
                colorDepth: window.screen.colorDepth,
                orientation: window.screen.orientation?.type || 'unknown'
              },
              timezoneOffset: new Date().getTimezoneOffset(),
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
            }),
            credentials: 'include'
          }).catch(console.error);
        }
      };
      
      // Track navigation events
      window.addEventListener('beforeunload', function() {
        window.ContextTracking.trackNavigation();
      });
      
      // Also send data periodically for long sessions
      setInterval(function() {
        window.ContextTracking.trackNavigation();
      }, 300000); // every 5 minutes
    })();
  `;
}

/**
 * Create necessary database tables for contextual analysis
 */
export async function createContextualAnalysisTables(): Promise<void> {
  try {
    // Create contextual_profiles table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS contextual_profiles (
        id SERIAL PRIMARY KEY,
        user_id INTEGER,
        session_id TEXT NOT NULL,
        ip_address TEXT NOT NULL,
        timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
        geo_data JSONB,
        device_data JSONB NOT NULL,
        access_patterns JSONB,
        anomaly_score INTEGER NOT NULL,
        last_activity TIMESTAMP WITH TIME ZONE NOT NULL,
        notes TEXT[])
    `);
    
    console.log('Contextual analysis tables created or verified');
  } catch (error) {
    console.error('Error creating contextual analysis tables:', error);
  }
}
