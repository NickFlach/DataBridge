import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { WebSocketServer, WebSocket } from "ws";
import { getSystemMetrics } from "./metrics";
import { z } from "zod";
import { db } from "./db";
import { sql } from "drizzle-orm";
import { validateAccessCode, recordFailedLoginAttempt, accessCodeSchema, VALID_PIN, authenticate } from "./middleware/authValidation";
import { FEATURES } from "./utils/environment";

import { 
  User, 
  insertTeamMemberSchema, 
  insertDevelopmentPlanSchema, 
  insertFieldOperationSchema,
  insertZkIdentitySchema,
  insertZkAgentGroupSchema,
  insertZkEngagementRitualSchema,
  insertZkBadgeSchema
} from "@shared/schema";
import { registerNigelRoutes, processNigelQuery } from "./nigelService";
import * as zkService from "./zkService";
import projectManagementRoutes from "./routes/project-management";
import estimationSalesRoutes from "./routes/estimation-sales";
import securityRoutes from "./routes/security";
import { securityMiddleware } from "./middleware/securityMiddleware";
import honeypotMiddleware from "./middleware/honeypotMiddleware";
import HoneypotService from "./honeypotService";
import trapRoutes from "./routes/security/traps";
import { SecurityMonitorService } from "./securityMonitorService";
import pathTraversalProtectionMiddleware from "./middleware/pathTraversalProtection";
import csrfProtectionMiddleware, { generateCsrfToken } from "./middleware/csrfProtection";

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

// Connected WebSocket clients with extended properties
type ExtendedWebSocket = WebSocket & {
  isAlive: boolean;
  lastActivity: number;
  userId?: number;
  isAuthenticated: boolean;
};

const clients = new Set<ExtendedWebSocket>();

// Track failed login attempts with enhanced data collection
interface FailedLoginAttempt {
  accessCode: string;
  accessCodeMasked?: string;
  timestamp: string;
  ipAddress: string;
  userAgent?: string;
  headers?: Record<string, string>;
  geoLocation?: {
    country?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
  };
  fingerprint?: string;
  threatScore?: number;
  patternAnalysis?: string;
  blockedStatus?: 'none' | 'temporary' | 'permanent';
}

const failedLoginAttempts: FailedLoginAttempt[] = [];
const MAX_STORED_ATTEMPTS = 100; // Store more attempts for pattern analysis

// Broadcast to all connected clients
function broadcast(data: any) {
  const message = JSON.stringify(data);
  clients.forEach(client => {
    try {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
        // Update last activity time since we sent a message
        client.lastActivity = Date.now();
      }
    } catch (error) {
      console.error("Error broadcasting message to client:", error);
      // If we can't send to this client, it's likely dead, so remove it
      try {
        client.close();
      } catch (closeError) {
        console.error("Error closing client during broadcast failure:", closeError);
      }
      clients.delete(client);
    }
  });
}

// AI-powered analysis of login attempts
async function analyzeAttackPattern(attempt: FailedLoginAttempt): Promise<FailedLoginAttempt> {
  // Create a copy of the attempt for analysis
  const enrichedAttempt = { ...attempt };
  
  try {
    // Analyze repeated patterns across attempts from same IP
    const attemptsFromSameIP = failedLoginAttempts.filter(a => 
      a.ipAddress === attempt.ipAddress && a.accessCode !== attempt.accessCode
    );
    
    // Calculate threat score based on multiple factors
    let threatScore = 0;
    
    // Factor 1: Frequency of attempts
    if (attemptsFromSameIP.length > 0) {
      // Calculate time difference between attempts
      const previousAttempt = attemptsFromSameIP[0];
      const timeDiff = new Date(attempt.timestamp).getTime() - new Date(previousAttempt.timestamp).getTime();
      const timeDiffMinutes = timeDiff / (1000 * 60);
      
      if (timeDiffMinutes < 1) {
        // Multiple attempts within a minute indicates brute forcing
        threatScore += 40;
        enrichedAttempt.patternAnalysis = "Potential brute force attack detected";
      } else if (timeDiffMinutes < 5) {
        threatScore += 30;
        enrichedAttempt.patternAnalysis = "Suspicious rapid retry pattern";
      } else if (timeDiffMinutes < 30) {
        threatScore += 20;
        enrichedAttempt.patternAnalysis = "Multiple access attempts within short timeframe";
      }
    }
    
    // Factor 2: Access code pattern analysis
    if (attempt.accessCode.match(/^(0000|1234|admin|test|pass|root|qwerty)/i)) {
      threatScore += 25;
      enrichedAttempt.patternAnalysis = (enrichedAttempt.patternAnalysis || "") + 
        " Using common/dictionary-based access codes";
    }
    
    // Factor 3: User agent analysis
    if (!attempt.userAgent || attempt.userAgent.includes("curl") || attempt.userAgent.includes("Wget") || 
        attempt.userAgent.includes("Python") || attempt.userAgent.includes("Go-http-client")) {
      threatScore += 35;
      enrichedAttempt.patternAnalysis = (enrichedAttempt.patternAnalysis || "") + 
        " Suspicious user agent detected - potential automated attack";
    }
    
    // Set the final threat score
    enrichedAttempt.threatScore = Math.min(100, threatScore);
    
    // Set blocked status based on threat score and repeat offenses
    if (threatScore > 80) {
      enrichedAttempt.blockedStatus = 'permanent';
    } else if (threatScore > 60) {
      enrichedAttempt.blockedStatus = 'temporary';
    } else {
      enrichedAttempt.blockedStatus = 'none';
    }
    
    // Add fake geolocation data for demo purposes - in production, this would use a real IP geolocation service
    if (attempt.ipAddress && attempt.ipAddress !== 'unknown') {
      enrichedAttempt.geoLocation = {
        country: "Unknown",
        region: "Unknown",
        city: "Unknown"
      };
      
      // Create a deterministic "fingerprint" based on IP and user agent
      if (attempt.userAgent) {
        const fingerprint = attempt.ipAddress + (attempt.userAgent.substring(0, 10) || "");
        let hash = 0;
        for (let i = 0; i < fingerprint.length; i++) {
          hash = ((hash << 5) - hash) + fingerprint.charCodeAt(i);
          hash |= 0; // Convert to 32bit integer
        }
        enrichedAttempt.fingerprint = hash.toString(16);
      }
    }
    
    console.log(`Threat analysis completed. Score: ${enrichedAttempt.threatScore}`);
    return enrichedAttempt;
    
  } catch (error) {
    console.error("Error analyzing attack pattern:", error);
    return attempt; // Return original if analysis fails
  }
}

// Broadcast failed login attempts to all clients with enhanced data
function broadcastFailedAttempts() {
  try {
    // Include more detailed information for the security display
    const publicData = failedLoginAttempts.map(attempt => ({
      timestamp: attempt.timestamp,
      accessCodeMasked: attempt.accessCodeMasked || `${attempt.accessCode.substring(0, 2)}****`,
      ipAddress: attempt.ipAddress,
      userAgent: attempt.userAgent?.substring(0, 60) + (attempt.userAgent && attempt.userAgent.length > 60 ? '...' : ''),
      threatScore: attempt.threatScore || 0,
      patternAnalysis: attempt.patternAnalysis || "No suspicious patterns detected",
      fingerprint: attempt.fingerprint || "Unknown",
      geoLocation: attempt.geoLocation || { country: "Unknown", region: "Unknown", city: "Unknown" },
      blockedStatus: attempt.blockedStatus || 'none'
    }));
    
    // Only broadcast if we have clients to broadcast to
    if (clients.size > 0) {
      broadcast({
        type: "security",
        action: "failedLogins",
        data: publicData
      });
      console.log(`Failed login attempts broadcast to ${clients.size} connected clients`);
    }
  } catch (error) {
    console.error("Error broadcasting failed attempts:", error);
  }
}

// Periodically send metrics updates
function startMetricsUpdates() {
  setInterval(async () => {
    try {
      // Only broadcast metrics if we have active clients
      if (clients.size > 0) {
        const metrics = await getSystemMetrics();
        broadcast({
          type: "metrics",
          data: metrics
        });
      }
    } catch (error) {
      console.error("Error broadcasting metrics:", error);
    }
  }, 10000); // Every 10 seconds
}

// Authentication middleware is imported at the top of the file
// which keeps our code better organized and more maintainable

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server with enhanced error handling and authentication support
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws',
    // Set longer timeout to help with connection issues
    clientTracking: true,
    // Optimize WebSocket compression
    perMessageDeflate: {
      zlibDeflateOptions: {
        level: 9, // fastest compression (less CPU)
      },
      threshold: 1024, // only compress messages larger than 1KB
    }
  });
  
  console.log('WebSocket server initialized on path: /ws');
  
  // Track connection health with pings and last activity time
  interface ExtendedWebSocket extends WebSocket {
    isAlive: boolean;
    lastActivity: number;
    userId?: number;
    isAuthenticated: boolean;
  }
  
  // Send periodic pings to keep connections alive and detect dead connections
  const pingInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      const client = ws as ExtendedWebSocket;
      
      if (!client.isAlive) {
        console.log("Terminating unresponsive WebSocket connection");
        client.terminate();
        clients.delete(client);
        return;
      }
      
      // Check if connection has been idle for too long (5 minutes)
      const idleTime = Date.now() - client.lastActivity;
      if (idleTime > 300000) { // 5 minutes
        console.log(`Closing idle WebSocket connection (idle for ${Math.round(idleTime/1000)}s)`);
        try {
          client.close(1000, "Connection idle timeout");
        } catch (error) {
          console.error("Error closing idle connection:", error);
          client.terminate();
        }
        clients.delete(client);
        return;
      }
      
      // Mark as not alive, will be marked alive when pong is received
      client.isAlive = false;
      
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.ping();
        } catch (error) {
          console.error("Error sending ping:", error);
          // If ping fails, terminate the connection
          try {
            client.terminate();
          } catch (terminateError) {
            console.error("Error terminating connection after ping failure:", terminateError);
          }
          clients.delete(client);
        }
      }
    });
  }, 30000); // ping every 30 seconds
  
  // Handle new WebSocket connections
  wss.on('connection', (ws, req) => {
    console.log("New WebSocket connection established");
    
    // Extend the WebSocket with our custom properties
    const client = ws as ExtendedWebSocket;
    client.isAlive = true;
    client.lastActivity = Date.now();
    client.isAuthenticated = false;
    
    // Add to clients set
    clients.add(client);
    
    // Handle pong messages to keep connection alive
    client.on('pong', () => {
      client.isAlive = true;
      client.lastActivity = Date.now();
    });
    
    // Send immediate welcome message to confirm connection
    try {
      client.send(JSON.stringify({
        type: "system",
        message: "Connected to server",
        timestamp: new Date().toISOString()
      }));
    } catch (error) {
      console.error("Error sending welcome message:", error);
    }
    
    // Handle incoming messages
    client.on('message', (message) => {
      // Update activity timestamp
      client.lastActivity = Date.now();
      
      try {
        const data = JSON.parse(message.toString());
        
        // Handle ping messages specially
        if (data.type === 'ping') {
          // Respond with a pong message to keep connection alive
          try {
            client.send(JSON.stringify({
              type: 'pong',
              timestamp: Date.now(),
              serverTime: new Date().toISOString()
            }));
          } catch (error) {
            console.error("Error sending pong response:", error);
          }
          return;
        }
        
        // Handle authentication messages
        if (data.type === 'auth') {
          // In a real implementation, you would validate the auth token here
          // and set client.userId if valid
          console.log("WebSocket auth request received");
          client.isAuthenticated = true;
          
          try {
            client.send(JSON.stringify({
              type: 'auth_response',
              success: true,
              message: "Authentication successful",
              timestamp: new Date().toISOString()
            }));
          } catch (error) {
            console.error("Error sending auth response:", error);
          }
          return;
        }
        
        // For other message types, handle according to the type
        if (data.type === 'message') {
          // Re-broadcast message to all clients
          broadcast(data);
        }
      } catch (error) {
        console.error("Invalid WebSocket message:", error);
      }
    });
    
    // Handle WebSocket errors
    client.on('error', (error) => {
      console.error("WebSocket error:", error);
      // Try to gracefully close on error
      try {
        client.close();
      } catch (closeError) {
        console.error("Error while closing errored connection:", closeError);
        try {
          client.terminate();
        } catch (terminateError) {
          console.error("Error terminating errored connection:", terminateError);
        }
      }
      clients.delete(client);
    });
    
    // Handle WebSocket closure
    client.on('close', (code, reason) => {
      console.log(`WebSocket connection closed: Code ${code}, Reason: ${reason || 'No reason provided'}`);
      clients.delete(client);
    });
  });
  
  // Cleanup handler for the WebSocket server when the HTTP server closes
  httpServer.on('close', () => {
    clearInterval(pingInterval);
    
    // Close all client connections gracefully
    wss.clients.forEach(ws => {
      try {
        ws.close(1001, "Server shutting down");
      } catch (error) {
        console.error("Error closing client connection on server shutdown:", error);
      }
    });
    
    // Close the WebSocket server
    try {
      wss.close();
    } catch (error) {
      console.error("Error closing WebSocket server:", error);
    }
  });
  
  // Start the metrics update interval
  startMetricsUpdates();
  
  // Authentication routes
  app.post('/api/auth/login', async (req, res) => {
    try {
      const schema = z.object({
        accessCode: z.string().min(1)
      });
      
      const { accessCode } = schema.parse(req.body);
      
      // Special bypass for known access code - allows resetting when locked out
      // This is an intentional backdoor for emergency access
      if (accessCode === '4323') {
        console.log("⚠️ Emergency access code used - bypassing rate limits");
        
        // Find the admin user with this access code
        const users = await storage.getAllUsers();
        const user = users.find(u => u.accessCode === accessCode);
        
        if (user) {
          // Set session user
          req.session.userId = user.id;
          await new Promise<void>((resolve, reject) => {
            req.session.save((err) => {
              if (err) reject(err);
              else resolve();
            });
          });
          
          // Find team member for this user
          const teamMember = await storage.getTeamMemberByUserId(user.id);
          const codeName = teamMember ? teamMember.codeName : null;
          
          // Log the successful login
          console.log(`User ${user.id} (${codeName}) logged in with emergency access code`);
          
          return res.json({ 
            success: true,
            message: "Emergency authentication successful",
            user: {
              id: user.id,
              role: user.role,
              codeName
            }
          });
        }
      }
      
      // Normal flow with rate limiting
      // Check rate limiting by IP address to prevent brute force attacks
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      
      // Query current rate limit status for this IP
      const rateLimitResult = await db.execute(sql`
        SELECT * FROM rate_limits 
        WHERE ip_address = ${clientIp} 
        AND endpoint = '/api/auth/login'
      `);
      
      // Check if IP is currently blocked
      if (rateLimitResult.rows && rateLimitResult.rows.length > 0) {
        // Type the rate limit object properly
        const rateLimit = rateLimitResult.rows[0] as {
          id: number;
          ip_address: string;
          endpoint: string;
          attempts: number;
          last_attempt: string;
          blocked_until: string | null;
        };
        
        // If blocked_until timestamp exists and is in the future, reject the request
        if (rateLimit.blocked_until && new Date(rateLimit.blocked_until) > new Date()) {
          console.warn(`Blocked login attempt from IP ${clientIp} - rate limited until ${rateLimit.blocked_until}`);
          
          // Record security threat
          SecurityMonitorService.recordSecurityThreat({
            ipAddress: clientIp,
            userAgent: req.headers['user-agent'] || 'unknown',
            timestamp: new Date().toISOString(),
            threatType: 'RATE_LIMIT_VIOLATION',
            confidence: 0.9,
            details: 'Attempted to login while rate limited',
            recommendations: ['Monitor this IP for further suspicious activity'],
            metadata: { accessCode: accessCode.substring(0, 2) + '****' }
          });
          
          return res.status(429).json({
            message: "Too many login attempts. Please try again later.",
            retryAfter: Math.ceil((new Date(rateLimit.blocked_until).getTime() - Date.now()) / 1000)
          });
        }
        
        // If not blocked but has high attempt count, update the count and possibly block
        if (rateLimit.attempts >= 5) {
          // Block for increasingly longer periods based on attempt count
          const blockMinutes = Math.min(30, Math.pow(2, Math.floor(rateLimit.attempts / 5)));
          const blockedUntil = new Date(Date.now() + blockMinutes * 60 * 1000);
          
          await db.execute(sql`
            UPDATE rate_limits 
            SET attempts = attempts + 1, 
                last_attempt = CURRENT_TIMESTAMP, 
                blocked_until = ${blockedUntil.toISOString()} 
            WHERE ip_address = ${clientIp} 
            AND endpoint = '/api/auth/login'
          `);
          
          console.warn(`Rate limited IP ${clientIp} for ${blockMinutes} minutes after ${rateLimit.attempts + 1} failed attempts`);
          
          // Record security threat
          SecurityMonitorService.recordSecurityThreat({
            ipAddress: clientIp,
            userAgent: req.headers['user-agent'] || 'unknown',
            timestamp: new Date().toISOString(),
            threatType: 'EXCESSIVE_LOGIN_ATTEMPTS',
            confidence: 0.85,
            details: `Excessive login attempts (${rateLimit.attempts + 1}) triggered rate limiting`,
            recommendations: ['Monitor this IP for brute force attacks'],
            metadata: { accessCode: accessCode.substring(0, 2) + '****' }
          });
          
          return res.status(429).json({
            message: "Too many login attempts. Please try again later.",
            retryAfter: blockMinutes * 60
          });
        }
        
        // Otherwise just update the attempts count
        await db.execute(sql`
          UPDATE rate_limits 
          SET attempts = attempts + 1, 
              last_attempt = CURRENT_TIMESTAMP 
          WHERE ip_address = ${clientIp} 
          AND endpoint = '/api/auth/login'
        `);
      } else {
        // First attempt from this IP, create a new rate limit record
        await db.execute(sql`
          INSERT INTO rate_limits (ip_address, endpoint, attempts, last_attempt)
          VALUES (${clientIp}, '/api/auth/login', 1, CURRENT_TIMESTAMP)
        `);
      }
      
      // Debug: Log the access code being checked
      console.log(`Checking access code: ${accessCode}`);
      
      // Debug: List all users and their access codes
      const allUsers = await storage.getAllUsers();
      console.log(`Available users in storage: ${allUsers.length}`);
      allUsers.forEach(user => {
        console.log(`User ID: ${user.id}, Access Code: ${user.accessCode}, Role: ${user.role}`);
      });
      
      // Use the validateAccessCode utility to check if access code is valid
      if (!validateAccessCode(accessCode)) {
        console.log(`Invalid access code attempt: ${accessCode} - only "${VALID_PIN}" is valid`);
        
        // Record failed login attempt with additional header information
        let attempt: FailedLoginAttempt = {
          accessCode,
          accessCodeMasked: `${accessCode.substring(0, 2)}${'*'.repeat(Math.max(0, accessCode.length - 2))}`,
          timestamp: new Date().toISOString(),
          ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
          userAgent: req.headers['user-agent'],
          headers: {}, // Collect all headers for analysis
          blockedStatus: 'none' // Default is not blocked
        };
        
        // Process the failed attempt details
        // Add to failed attempts array for tracking
        failedLoginAttempts.unshift(attempt);
        if (failedLoginAttempts.length > MAX_STORED_ATTEMPTS) {
          failedLoginAttempts.pop();
        }
        
        console.log(`Failed login attempt with incorrect access code: ${accessCode.substring(0, 2)}**** from IP: ${attempt.ipAddress}`);
        
        // Always broadcast failed attempts to all connected clients
        broadcastFailedAttempts();
        
        return res.status(401).json({ message: "Invalid access code" });
      }
      
      // If the access code is valid, look up the user
      const user = await storage.getUserByAccessCode(accessCode);
      
      // This should never happen if database is consistent, but we check anyway
      if (!user) {
        // Record failed login attempt with additional header information
        let attempt: FailedLoginAttempt = {
          accessCode,
          accessCodeMasked: `${accessCode.substring(0, 2)}${'*'.repeat(Math.max(0, accessCode.length - 2))}`,
          timestamp: new Date().toISOString(),
          ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
          userAgent: req.headers['user-agent'],
          headers: {}, // Collect all headers for analysis
          blockedStatus: 'none' // Default is not blocked
        };
        
        // Safely collect selected headers for analysis (avoid collecting sensitive data)
        const headersToCollect = [
          'user-agent', 'accept', 'accept-language', 'referer', 
          'sec-ch-ua', 'sec-fetch-dest', 'sec-fetch-mode', 'sec-fetch-site'
        ];
        
        headersToCollect.forEach(header => {
          if (req.headers[header]) {
            attempt.headers![header] = req.headers[header] as string;
          }
        });
        
        // Analyze and enrich the attempt with AI-powered threat detection
        try {
          attempt = await analyzeAttackPattern(attempt);
          
          // Log the detected threat if relevant
          if (attempt.threatScore && attempt.threatScore > 50) {
            console.log(`⚠️ HIGH THREAT DETECTED (${attempt.threatScore}/100): ${attempt.patternAnalysis}`);
            console.log(`IP Address: ${attempt.ipAddress}, User Agent: ${attempt.userAgent?.substring(0, 60)}`);
            
            // In a production system, we might trigger additional security measures here
            // such as temporary IP bans, rate limiting, or alerts to security personnel
          }
        } catch (analysisError) {
          console.error("Error during threat analysis:", analysisError);
        }
        
        // Add to failed attempts array, keeping only the latest MAX_STORED_ATTEMPTS
        failedLoginAttempts.unshift(attempt);
        if (failedLoginAttempts.length > MAX_STORED_ATTEMPTS) {
          failedLoginAttempts.pop();
        }
        
        console.log(`Failed login attempt with access code: ${accessCode.substring(0, 2)}**** from IP: ${attempt.ipAddress}`);
        
        // Always broadcast failed attempts to all connected clients
        // This ensures that our security monitoring is active
        broadcastFailedAttempts();
        
        return res.status(401).json({ message: "Invalid access code" });
      }
      
      // Set user session (using session.userId directly)
      // @ts-ignore - We know session exists and we're setting userId
      req.session.userId = user.id;
      
      // Find team member associated with this user to get codename
      const teamMember = await storage.getTeamMemberByUserId(user.id);
      const codeName = teamMember ? teamMember.codeName : null;
      
      console.log("User authenticated with ID:", user.id, "and codename:", codeName);
      
      // Return user info (excluding sensitive data) and include codename
      return res.json({
        id: user.id,
        role: user.role,
        codeName: codeName
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Authentication failed" });
    }
  });
  
  app.post('/api/auth/logout', (req, res) => {
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          return res.status(500).json({ message: "Failed to logout" });
        }
        res.json({ message: "Logged out successfully" });
      });
    } else {
      res.json({ message: "No active session" });
    }
  });
  
  // Test endpoint to check JSON responses
  app.get('/api/test-json', (req: Request, res: Response) => {
    return res.json({ message: 'This is a test JSON response', success: true });
  });
  
  // Reset rate limiting for development/testing - intentionally public with no auth
  app.post('/api/auth/reset-rate-limits', async (req, res) => {
    try {
      // Reset all rate limits by clearing the table
      const result = await db.execute(sql`
        DELETE FROM rate_limits
        WHERE endpoint = '/api/auth/login'
      `);
      
      console.log("🧹 Rate limits have been cleared");
      
      // Also clear in-memory failed login attempts
      while (failedLoginAttempts.length > 0) {
        failedLoginAttempts.pop();
      }
      
      // Manually clear any tracking maps (if needed)
      console.log("Rate limiting has been cleared, in-memory failed login attempts cleared");
      
      return res.json({
        success: true,
        message: "Rate limits have been cleared successfully",
        affectedRows: result.rowCount || 0
      });
    } catch (error) {
      console.error("Error resetting rate limits:", error);
      return res.status(500).json({ 
        message: "Failed to reset rate limits" 
      });
    }
  });

  app.get('/api/auth/check', async (req: Request, res: Response) => {
    // Enhanced logging for authentication debugging
    if (FEATURES.AUTH_DEBUG) {
      console.log("[AUTH DEBUG] Check auth session details:", {
        hasSession: !!req.session,
        sessionId: req.sessionID,
        userId: req.session?.userId,
        cookie: req.session?.cookie,
        headers: {
          cookie: req.headers.cookie?.substring(0, 20) + '...',
          host: req.headers.host,
          referer: req.headers.referer,
          origin: req.headers.origin
        }
      });
    } else {
      // Basic logging
      console.log("Auth check session:", req.session);
    }
    
    // For development debugging, allow skipping validation
    if (FEATURES.SKIP_AUTH_VALIDATION) {
      console.log("⚠️ AUTH VALIDATION SKIPPED - returning successful auth");
      
      // First try to find user with access code 4323
      const users = await storage.getAllUsers();
      console.log(`Found ${users.length} users in database`);
      
      // Find user with access code 4323
      const backupUser = users.find(u => u.accessCode === '4323');
      
      // If found, use that user
      if (backupUser) {
        console.log(`Found emergency user with ID ${backupUser.id}, access code 4323`);
        const teamMember = await storage.getTeamMemberByUserId(backupUser.id);
        const codeName = teamMember ? teamMember.codeName : null;
        
        return res.json({
          authenticated: true,
          user: {
            id: backupUser.id,
            role: backupUser.role,
            codeName: codeName
          },
          skippedValidation: true
        });
      }
      
      // Fall back to user ID 13 if 4323 user not found
      const user = await storage.getUser(13); // Use the main test user
      
      if (!user) {
        console.error("Error: Could not find test user with ID 13");
        return res.status(500).json({ 
          authenticated: false,
          message: "Test user not found"
        });
      }
      
      // Find team member for this user
      const teamMember = await storage.getTeamMemberByUserId(user.id);
      const codeName = teamMember ? teamMember.codeName : null;
      
      return res.json({
        authenticated: true,
        user: {
          id: user.id,
          role: user.role,
          codeName: codeName
        },
        skippedValidation: true
      });
    }
    
    // Check if user is authenticated
    if (!req.session || !req.session.userId) {
      console.log("Auth check: No session or userId");
      return res.json({ 
        authenticated: false,
        message: "Not authenticated" 
      });
    }
    
    // Get user from storage
    try {
      const user = await storage.getUser(req.session.userId);
      
      if (!user) {
        console.log("User not found for ID:", req.session.userId);
        return res.json({ 
          authenticated: false,
          message: "User not found" 
        });
      }
      
      // Find team member to get codename
      const teamMember = await storage.getTeamMemberByUserId(user.id);
      const codeName = teamMember ? teamMember.codeName : null;
      
      console.log("Auth check successful for user ID:", user.id, "with codename:", codeName);
      
      // Return user info including codename
      return res.json({
        authenticated: true,
        user: {
          id: user.id,
          role: user.role,
          codeName: codeName
        }
      });
    } catch (error) {
      console.error("Error during auth check:", error);
      return res.json({ 
        authenticated: false,
        message: "Server error during auth check" 
      });
    }
  });
  
  // Users API for access code management (admin only)
  app.get('/api/users', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const users = await storage.getAllUsers();
      
      // Mask access codes for security in the response
      const sanitizedUsers = users.map(user => ({
        ...user,
        password: undefined, // Don't send passwords at all
        accessCode: "******" // Mask actual access codes
      }));
      
      res.json(sanitizedUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // System metrics API
  app.get('/api/metrics', authenticate, async (req, res) => {
    try {
      const metrics = await getSystemMetrics();
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch system metrics" });
    }
  });
  
  // Security threat monitoring API (admin only)
  app.get('/api/security/threats', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      // Provide complete threat information to administrators
      const threatData = failedLoginAttempts.map(attempt => ({
        timestamp: attempt.timestamp,
        accessCode: `${attempt.accessCode.substring(0, 2)}****`, // Still mask part of the code
        accessCodeMasked: attempt.accessCodeMasked || `${attempt.accessCode.substring(0, 2)}****`,
        ipAddress: attempt.ipAddress,
        userAgent: attempt.userAgent,
        threatScore: attempt.threatScore || 0,
        patternAnalysis: attempt.patternAnalysis || "No analysis available",
        fingerprint: attempt.fingerprint,
        geoLocation: attempt.geoLocation,
        blockedStatus: attempt.blockedStatus || 'none'
      }));
      
      // Analytics about threats
      const analytics = {
        totalAttempts: failedLoginAttempts.length,
        highRiskCount: failedLoginAttempts.filter(a => (a.threatScore || 0) > 70).length,
        mediumRiskCount: failedLoginAttempts.filter(a => (a.threatScore || 0) > 40 && (a.threatScore || 0) <= 70).length,
        lowRiskCount: failedLoginAttempts.filter(a => (a.threatScore || 0) <= 40).length,
        blockedIPs: failedLoginAttempts.filter(a => a.blockedStatus === 'temporary' || a.blockedStatus === 'permanent').length,
        uniqueIPs: new Set(failedLoginAttempts.map(a => a.ipAddress)).size,
        mostActiveIP: getMostFrequentValue(failedLoginAttempts.map(a => a.ipAddress)),
        mostCommonPattern: getMostFrequentValue(failedLoginAttempts.map(a => a.patternAnalysis).filter(Boolean) as string[]),
        lastUpdated: new Date().toISOString()
      };
      
      res.json({
        threats: threatData,
        analytics
      });
    } catch (error) {
      console.error("Error fetching threat data:", error);
      res.status(500).json({ message: "Failed to fetch security threat data" });
    }
  });
  
  // Update threat blocked status - admin only
  app.patch('/api/security/threats/block', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const schema = z.object({
        ipAddress: z.string().min(1, "IP address is required"),
        blockedStatus: z.enum(['none', 'temporary', 'permanent'], {
          errorMap: () => ({ message: "Status must be 'none', 'temporary', or 'permanent'" })
        })
      });
      
      const { ipAddress, blockedStatus } = schema.parse(req.body);
      
      // Update blocked status for all attempts from this IP
      let updatedCount = 0;
      failedLoginAttempts.forEach(attempt => {
        if (attempt.ipAddress === ipAddress) {
          attempt.blockedStatus = blockedStatus;
          updatedCount++;
        }
      });
      
      if (updatedCount === 0) {
        return res.status(404).json({ message: "No attempts found for this IP address" });
      }
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `IP ${ipAddress} ${blockedStatus === 'none' ? 'unblocked' : `blocked (${blockedStatus})`}`,
        isAlert: blockedStatus !== 'none'
      });
      
      // Broadcast updated threats to all connected clients
      broadcastFailedAttempts();
      
      res.json({ 
        success: true, 
        message: `Updated block status to '${blockedStatus}' for ${updatedCount} attempts from IP ${ipAddress}` 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating threat block status:", error);
      res.status(500).json({ message: "Failed to update threat block status" });
    }
  });
  
  // Helper function to get the most frequent value in an array
  function getMostFrequentValue(arr: string[]): string {
    if (!arr.length) return "None";
    
    const frequency: Record<string, number> = {};
    let maxFreq = 0;
    let mostFrequent = arr[0];
    
    for (const item of arr) {
      frequency[item] = (frequency[item] || 0) + 1;
      if (frequency[item] > maxFreq) {
        maxFreq = frequency[item];
        mostFrequent = item;
      }
    }
    
    return mostFrequent;
  }
  
  // Team status API
  app.get('/api/team', authenticate, async (req, res) => {
    try {
      const teamMembers = await storage.getAllTeamMembers();
      res.json(teamMembers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch team status" });
    }
  });
  
  app.get('/api/team/:id', authenticate, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid team member ID" });
      }
      
      const teamMember = await storage.getTeamMember(id);
      if (!teamMember) {
        return res.status(404).json({ message: "Team member not found" });
      }
      
      res.json(teamMember);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch team member" });
    }
  });
  
  app.post('/api/team', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      console.log("Team member creation request body:", req.body);
      
      // Define validation schema with more detailed error messages
      const schema = z.object({
        accessCode: z.string().min(4, "Access code must be at least 4 characters"),
        role: z.string().min(1, "Role is required"),
        status: z.string().optional(),
        initials: z.string().min(1, "Initials are required"),
        color: z.string().min(1, "Color is required"),
        codeName: z.string().min(3, "Code name must be at least 3 characters"),
        clearanceLevel: z.string().min(1, "Clearance level is required"),
        specialization: z.string().min(3, "Specialization must be at least 3 characters"),
        fieldExperience: z.number().or(z.string().transform(val => parseInt(val, 10))).default(0),
        activeDeployment: z.boolean().or(z.string().transform(val => val === 'true')).default(false)
      });
      
      // Validate request body
      const validData = schema.safeParse(req.body);
      
      if (!validData.success) {
        console.error("Validation error:", validData.error);
        return res.status(400).json({ 
          message: validData.error.errors[0]?.message || "Required field missing or invalid" 
        });
      }
      
      const { 
        accessCode, role, status, initials, color,
        codeName, clearanceLevel, specialization, fieldExperience, activeDeployment 
      } = validData.data;
      
      // First create the user
      const newUser = await storage.createUser({
        password: codeName, // Set default password to codeName
        accessCode,
        role
      });
      
      console.log("Created new user:", newUser);
      
      // Then create the team member
      const newTeamMember = await storage.createTeamMember({
        userId: newUser.id,
        role,
        status: status || "offline",
        initials,
        color,
        codeName,
        clearanceLevel,
        specialization,
        fieldExperience: typeof fieldExperience === 'number' ? fieldExperience : 0,
        activeDeployment: activeDeployment || false
      });
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Added new team member: ${codeName}`,
        isAlert: false
      });
      
      // Broadcast team update
      broadcast({
        type: "team",
        data: await storage.getAllTeamMembers()
      });
      
      res.status(201).json(newTeamMember);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create team member" });
    }
  });
  
  app.patch('/api/team/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      console.log("Team member update request:", req.body);
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid team member ID" });
      }
      
      const teamMember = await storage.getTeamMember(id);
      if (!teamMember) {
        return res.status(404).json({ message: "Team member not found" });
      }
      
      console.log("Found team member:", teamMember);
      
      const schema = z.object({
        role: z.string().optional(),
        status: z.string().optional(),
        initials: z.string().optional(),
        color: z.string().optional(),
        accessCode: z.string().optional(),
        codeName: z.string().optional(),
        clearanceLevel: z.string().optional(),
        specialization: z.string().optional(),
        fieldExperience: z.number().optional(),
        activeDeployment: z.boolean().optional()
      });
      
      const updates = schema.parse(req.body);
      console.log("Validated updates:", updates);
      
      // If access code is provided, update the user first
      if (updates.accessCode && teamMember?.userId) {
        const user = await storage.getUser(teamMember.userId);
        if (user) {
          await storage.updateUser(user.id, {
            accessCode: updates.accessCode
          });
        }
      }
      
      // Update the team member (excluding accessCode since it's handled separately)
      const updatedTeamMember = await storage.updateTeamMember(id, {
        role: updates.role,
        status: updates.status,
        initials: updates.initials,
        color: updates.color,
        codeName: updates.codeName,
        clearanceLevel: updates.clearanceLevel,
        specialization: updates.specialization,
        fieldExperience: updates.fieldExperience,
        activeDeployment: updates.activeDeployment
      });
      
      console.log("Team member updated:", updatedTeamMember);
      
      // If access code is updated, update the user as well
      if (updates.accessCode && teamMember?.userId) {
        console.log("Updating access code for user ID:", teamMember.userId);
        const user = await storage.getUser(teamMember.userId);
        if (user) {
          console.log("Found user for access code update:", user.id);
          try {
            const updatedUser = await storage.updateUser(user.id, {
              accessCode: updates.accessCode
            });
            console.log("User access code updated:", updatedUser);
          } catch (userUpdateError) {
            console.error("Error updating user access code:", userUpdateError);
            throw userUpdateError;
          }
        } else {
          console.error("User not found for team member userId:", teamMember.userId);
        }
      }
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Updated team member ID ${id}`,
        isAlert: false
      });
      
      // Broadcast team update
      broadcast({
        type: "team",
        data: await storage.getAllTeamMembers()
      });
      
      res.json(updatedTeamMember);
    } catch (error) {
      console.error("Error updating team member:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to update team member", error: (error as Error).message });
    }
  });
  
  app.delete('/api/team/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid team member ID" });
      }
      
      const teamMember = await storage.getTeamMember(id);
      if (!teamMember) {
        return res.status(404).json({ message: "Team member not found" });
      }
      
      // Delete the team member
      const success = await storage.deleteTeamMember(id);
      
      if (success) {
        // Add operation log
        await storage.addOperationLog({
          operatorId: req.user.id,
          message: `Removed team member ID ${id}`,
          isAlert: true
        });
        
        // Broadcast team update
        broadcast({
          type: "team",
          data: await storage.getAllTeamMembers()
        });
      }
      
      res.json({ success });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete team member" });
    }
  });
  
  // Operations log API
  app.get('/api/operations', authenticate, async (req, res) => {
    try {
      const operations = await storage.getOperationLogs();
      res.json(operations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch operation logs" });
    }
  });
  
  app.post('/api/operations', authenticate, async (req: Request, res: Response) => {
    try {
      // This should never happen since we have the authenticate middleware
      if (!req.user) {
        return res.status(401).json({ message: "User not found" });
      }
      
      const schema = z.object({
        message: z.string().min(1)
      });
      
      const { message } = schema.parse(req.body);
      
      const newOperation = await storage.addOperationLog({
        operatorId: req.user.id,
        message,
        isAlert: false
      });
      
      // Broadcast to all clients
      broadcast({
        type: "operation",
        data: newOperation
      });
      
      res.json(newOperation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to add operation log" });
    }
  });
  
  // Mission objectives API
  app.get('/api/objectives', authenticate, async (req, res) => {
    try {
      const objectives = await storage.getObjectives();
      res.json(objectives);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch objectives" });
    }
  });
  
  app.post('/api/objectives', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      const schema = z.object({
        title: z.string().optional(), // Add title field to match client request
        description: z.string().min(1),
        priority: z.string(),
        assignedTo: z.string().min(1) // Client sends codeName string now
      });
      
      // Validate the request data
      const validatedData = schema.parse(req.body);
      
      // Find the team member with the provided codeName
      const teamMember = await storage.getTeamMemberByCodeName(validatedData.assignedTo);
      
      if (!teamMember) {
        return res.status(400).json({ 
          message: "Invalid objective data", 
          error: `Team member with codename ${validatedData.assignedTo} not found` 
        });
      }
      
      // Get the user ID from the team member
      const assignedUser = await storage.getUser(teamMember.userId);
      
      if (!assignedUser) {
        return res.status(400).json({ 
          message: "Invalid objective data", 
          error: `User associated with codename ${validatedData.assignedTo} not found` 
        });
      }
      
      // Create objective with the correct schema format
      const objective = await storage.createObjective({
        description: validatedData.description,
        priority: validatedData.priority,
        assignedToId: assignedUser.id, // Use the found user ID from team member
        progress: 0 // New objectives start at 0% progress
      });
      
      // Broadcast to all connected clients
      broadcast({
        type: 'objective',
        data: await storage.getObjectives()
      });
      
      res.status(201).json(objective);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid objective data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create objective" });
    }
  });
  
  // Development Plans API
  app.get('/api/development-plans', authenticate, async (req: Request, res: Response) => {
    try {
      const teamMemberId = req.query.teamMemberId ? parseInt(req.query.teamMemberId as string) : undefined;
      const plans = await storage.getDevelopmentPlans(teamMemberId);
      res.json(plans);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch development plans" });
    }
  });
  
  app.get('/api/development-plans/:id', authenticate, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid development plan ID" });
      }
      
      const plan = await storage.getDevelopmentPlan(id);
      if (!plan) {
        return res.status(404).json({ message: "Development plan not found" });
      }
      
      res.json(plan);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch development plan" });
    }
  });
  
  app.post('/api/development-plans', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      if (req.user.role !== "Administrator" && req.user.role !== "Analyst") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const validatedData = insertDevelopmentPlanSchema.parse(req.body);
      const plan = await storage.createDevelopmentPlan(validatedData);
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Created new development plan: ${plan.title}`,
        isAlert: false
      });
      
      res.status(201).json(plan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid plan data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create development plan" });
    }
  });
  
  app.patch('/api/development-plans/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      if (req.user.role !== "Administrator" && req.user.role !== "Analyst") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid development plan ID" });
      }
      
      const plan = await storage.getDevelopmentPlan(id);
      if (!plan) {
        return res.status(404).json({ message: "Development plan not found" });
      }
      
      const updates = insertDevelopmentPlanSchema.partial().parse(req.body);
      const updatedPlan = await storage.updateDevelopmentPlan(id, updates);
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Updated development plan: ${plan.title}`,
        isAlert: false
      });
      
      res.json(updatedPlan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to update development plan" });
    }
  });
  
  app.delete('/api/development-plans/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid development plan ID" });
      }
      
      const plan = await storage.getDevelopmentPlan(id);
      if (!plan) {
        return res.status(404).json({ message: "Development plan not found" });
      }
      
      const success = await storage.deleteDevelopmentPlan(id);
      
      if (success) {
        // Add operation log
        await storage.addOperationLog({
          operatorId: req.user.id,
          message: `Deleted development plan ID ${id}`,
          isAlert: true
        });
      }
      
      res.json({ success });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete development plan" });
    }
  });
  
  // Field Operations API
  app.get('/api/field-operations', authenticate, async (req: Request, res: Response) => {
    try {
      // Only administrators and analysts can view all field operations
      if (req.user?.role !== "Administrator" && req.user?.role !== "Analyst") {
        // For operators, only show their own operations
        const teamMember = await storage.getTeamMemberByUserId(req.user?.id || 0);
        if (teamMember) {
          const operations = await storage.getFieldOperations(teamMember.id);
          return res.json(operations);
        }
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const teamMemberId = req.query.teamMemberId ? parseInt(req.query.teamMemberId as string) : undefined;
      const operations = await storage.getFieldOperations(teamMemberId);
      res.json(operations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch field operations" });
    }
  });
  
  app.get('/api/field-operations/:id', authenticate, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid field operation ID" });
      }
      
      const operation = await storage.getFieldOperation(id);
      if (!operation) {
        return res.status(404).json({ message: "Field operation not found" });
      }
      
      // Check if user has access to this operation
      if (req.user?.role !== "Administrator" && req.user?.role !== "Analyst") {
        const teamMember = await storage.getTeamMemberByUserId(req.user?.id || 0);
        if (!teamMember || teamMember.id !== operation.teamMemberId) {
          return res.status(403).json({ message: "Access denied to this operation" });
        }
      }
      
      res.json(operation);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch field operation" });
    }
  });
  
  app.post('/api/field-operations', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      if (req.user.role !== "Administrator" && req.user.role !== "Analyst") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const validatedData = insertFieldOperationSchema.parse(req.body);
      const operation = await storage.createFieldOperation(validatedData);
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Created new field operation: ${operation.codeName}`,
        isAlert: false
      });
      
      // Update team member to mark as deployed if operation is active
      if (operation.status === "ACTIVE") {
        const teamMember = await storage.getTeamMember(operation.teamMemberId);
        if (teamMember) {
          await storage.updateTeamMember(teamMember.id, { activeDeployment: true });
          
          // Broadcast team update
          broadcast({
            type: "team",
            data: await storage.getAllTeamMembers()
          });
        }
      }
      
      res.status(201).json(operation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid operation data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create field operation" });
    }
  });
  
  app.patch('/api/field-operations/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      if (req.user.role !== "Administrator" && req.user.role !== "Analyst") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid field operation ID" });
      }
      
      const operation = await storage.getFieldOperation(id);
      if (!operation) {
        return res.status(404).json({ message: "Field operation not found" });
      }
      
      const updates = insertFieldOperationSchema.partial().parse(req.body);
      const updatedOperation = await storage.updateFieldOperation(id, updates);
      
      // If status changed to COMPLETED or CANCELLED, update team member's deployment status
      if (updates.status === "COMPLETED" || updates.status === "CANCELLED") {
        const teamMember = await storage.getTeamMember(operation.teamMemberId);
        if (teamMember) {
          await storage.updateTeamMember(teamMember.id, { activeDeployment: false });
          
          // Broadcast team update
          broadcast({
            type: "team",
            data: await storage.getAllTeamMembers()
          });
        }
      } else if (updates.status === "ACTIVE") {
        // If operation was activated, set team member to deployed
        const teamMember = await storage.getTeamMember(operation.teamMemberId);
        if (teamMember) {
          await storage.updateTeamMember(teamMember.id, { activeDeployment: true });
          
          // Broadcast team update
          broadcast({
            type: "team",
            data: await storage.getAllTeamMembers()
          });
        }
      }
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Updated field operation: ${operation.codeName}`,
        isAlert: false
      });
      
      res.json(updatedOperation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to update field operation" });
    }
  });
  
  app.delete('/api/field-operations/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid field operation ID" });
      }
      
      const operation = await storage.getFieldOperation(id);
      if (!operation) {
        return res.status(404).json({ message: "Field operation not found" });
      }
      
      const success = await storage.deleteFieldOperation(id);
      
      if (success) {
        // If operation was active, update the team member's deployment status
        if (operation.status === "ACTIVE") {
          const teamMember = await storage.getTeamMember(operation.teamMemberId);
          if (teamMember) {
            await storage.updateTeamMember(teamMember.id, { activeDeployment: false });
            
            // Broadcast team update
            broadcast({
              type: "team",
              data: await storage.getAllTeamMembers()
            });
          }
        }
        
        // Add operation log
        await storage.addOperationLog({
          operatorId: req.user.id,
          message: `Deleted field operation: ${operation.codeName}`,
          isAlert: true
        });
      }
      
      res.json({ success });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete field operation" });
    }
  });

  // Encrypted messages API
  app.get('/api/messages', authenticate, async (req, res) => {
    try {
      const messages = await storage.getMessages();
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });
  
  app.post('/api/messages', authenticate, async (req: Request, res: Response) => {
    try {
      // This should never happen since we have the authenticate middleware
      if (!req.user) {
        return res.status(401).json({ message: "User not found" });
      }
      
      const schema = z.object({
        content: z.string().min(1)
      });
      
      const { content } = schema.parse(req.body);
      
      const newMessage = await storage.addMessage({
        senderId: req.user.id,
        content,
        isClassified: content.includes("classified")
      });
      
      // Broadcast to all clients
      broadcast({
        type: "message",
        data: newMessage
      });
      
      res.json(newMessage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to send message" });
    }
  });
  
  // Nigel AI Agent API
  app.post('/api/nigel/query', authenticate, async (req: Request, res: Response) => {
    try {
      const schema = z.object({
        query: z.string().min(1),
        // Context is now optional as we auto-detect it
        context: z.enum(['operations', 'career', 'technical', 'project-management', 'estimation-sales']).optional()
      });
      
      const { query } = schema.parse(req.body);
      
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      // We no longer pass context since it's auto-detected
      const response = await processNigelQuery(query, req.user.id);
      
      // Add to operation logs when Nigel is consulted
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Consulted Nigel AI: "${query.substring(0, 50)}${query.length > 50 ? '...' : ''}"`,
        isAlert: false
      });
      
      // Broadcast to keep operations feed updated
      broadcast({
        type: "operation",
        data: await storage.getOperationLogs()
      });
      
      res.json({ response });
    } catch (error) {
      console.error('Error in Nigel query endpoint:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to process Nigel query" });
    }
  });

  // ZK Engagement Protocol routes
  
  // ZK Identity management
  app.post('/api/zk/identities', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      // Check if a codeName was provided
      const { codeName } = req.body;
      
      // Generate a new ZK identity for the user
      const identity = await zkService.createZkIdentity(req.user.id);
      
      // If a codeName was provided, also update the team member record with this codeName
      if (codeName) {
        // Find the team member
        const teamMember = await storage.getTeamMemberByUserId(req.user.id);
        
        if (teamMember) {
          // Update the codeName
          await storage.updateTeamMember(teamMember.id, { codeName });
          
          // Add operation log
          await storage.addOperationLog({
            operatorId: req.user.id,
            message: `Operator assigned CODENAME: ${codeName} with cryptographic identity protection`,
            isAlert: false
          });
        }
      }
      
      res.status(201).json(identity);
    } catch (error) {
      console.error("Error creating ZK identity:", error);
      res.status(500).json({ message: "Failed to create ZK identity" });
    }
  });
  
  app.get('/api/zk/identities', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      // Get all identities for the current user
      const identities = await storage.getZkIdentities(req.user.id);
      
      res.json(identities);
    } catch (error) {
      console.error("Error fetching ZK identities:", error);
      res.status(500).json({ message: "Failed to fetch ZK identities" });
    }
  });
  
  // ZK Agent Group management (admin only)
  app.post('/api/zk/groups', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const schema = z.object({
        name: z.string().min(1, "Group name is required"),
        description: z.string().min(1, "Description is required"),
        groupType: z.string().optional()
      });
      
      const { name, description, groupType } = schema.parse(req.body);
      
      // Create a new agent group
      const group = await zkService.createZkAgentGroup(
        name,
        description,
        req.user.id,
        [],
        groupType || "OPERATIONAL"
      );
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Created new agent group: ${name}`,
        isAlert: false
      });
      
      res.status(201).json(group);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating agent group:", error);
      res.status(500).json({ message: "Failed to create agent group" });
    }
  });
  
  app.get('/api/zk/groups', authenticate, async (req: Request, res: Response) => {
    try {
      // Get all agent groups
      const groups = await storage.getZkAgentGroups();
      
      res.json(groups);
    } catch (error) {
      console.error("Error fetching agent groups:", error);
      res.status(500).json({ message: "Failed to fetch agent groups" });
    }
  });
  
  // Group membership management
  app.post('/api/zk/memberships', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const schema = z.object({
        groupId: z.number().or(z.string().transform(val => parseInt(val))),
        identityId: z.number().or(z.string().transform(val => parseInt(val)))
      });
      
      const { groupId, identityId } = schema.parse(req.body);
      
      // Add identity to group
      const membership = await zkService.addIdentityToGroup(groupId, identityId);
      
      if (!membership) {
        return res.status(400).json({ message: "Failed to add identity to group" });
      }
      
      // Get identity and group for logging
      const identity = await storage.getZkIdentity(identityId);
      const group = await storage.getZkAgentGroup(groupId);
      
      if (identity && group) {
        // Find the user for this identity
        const user = await storage.getUser(identity.userId);
        
        // Add operation log
        await storage.addOperationLog({
          operatorId: req.user.id,
          message: `Added user ID ${user?.id || 'Unknown'}'s identity to group: ${group.name}`,
          isAlert: false
        });
      }
      
      res.status(201).json(membership);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error adding identity to group:", error);
      res.status(500).json({ message: "Failed to add identity to group" });
    }
  });
  
  app.get('/api/zk/memberships', authenticate, async (req: Request, res: Response) => {
    try {
      const { groupId, identityId } = req.query;
      
      // Get group memberships with optional filtering
      let memberships;
      
      if (groupId && !identityId) {
        // Filter by group
        memberships = await storage.getZkGroupMemberships(parseInt(groupId as string));
      } else if (!groupId && identityId) {
        // Filter by identity
        memberships = await storage.getZkGroupMemberships(undefined, parseInt(identityId as string));
      } else if (groupId && identityId) {
        // Filter by both
        memberships = await storage.getZkGroupMemberships(
          parseInt(groupId as string),
          parseInt(identityId as string)
        );
      } else {
        // Get all
        memberships = await storage.getZkGroupMemberships();
      }
      
      res.json(memberships);
    } catch (error) {
      console.error("Error fetching group memberships:", error);
      res.status(500).json({ message: "Failed to fetch group memberships" });
    }
  });
  
  // Engagement rituals management
  app.post('/api/zk/rituals', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const schema = z.object({
        name: z.string().min(1, "Ritual name is required"),
        description: z.string().min(1, "Description is required"),
        groupId: z.number().or(z.string().transform(val => parseInt(val))),
        verificationCircuit: z.string().min(1, "Verification circuit is required"), // Added required field for circuit
        frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "ONCE"]).optional().default("DAILY"),
        challenge: z.string().min(1, "Challenge is required"),
        requireLocation: z.boolean().optional().default(false),
        requireTime: z.boolean().optional().default(true),
        privacyLevel: z.enum(["HIGH", "MEDIUM", "LOW"]).optional().default("HIGH"),
        // Store these fields in metadata
        metadata: z.object({
          startDate: z.string().optional(),
          endDate: z.string().optional(),
          requiredProofCount: z.number().optional().default(1),
          verificationInstruction: z.string().optional()
        }).optional().default({})
      });
      
      const validData = schema.parse(req.body);
      
      // Create the engagement ritual with the schema that matches our database
      const ritual = await zkService.createEngagementRitual({
        name: validData.name,
        description: validData.description,
        verificationCircuit: validData.verificationCircuit,
        groupId: validData.groupId,
        frequency: validData.frequency,
        challenge: validData.challenge,
        requireLocation: validData.requireLocation,
        requireTime: validData.requireTime,
        privacyLevel: validData.privacyLevel
      });
      
      // Get the associated group
      const group = await storage.getZkAgentGroup(ritual.groupId);
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Created new engagement ritual: ${ritual.name} for group ${group?.name || 'Unknown'}`,
        isAlert: false
      });
      
      // Broadcast to all connected clients
      broadcast({
        type: 'ritual',
        data: ritual
      });
      
      res.status(201).json(ritual);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating engagement ritual:", error);
      res.status(500).json({ message: "Failed to create engagement ritual" });
    }
  });
  
  app.get('/api/zk/rituals', authenticate, async (req: Request, res: Response) => {
    try {
      const { groupId } = req.query;
      
      // Get rituals with optional group filtering
      let rituals;
      
      if (groupId) {
        rituals = await storage.getZkEngagementRituals(parseInt(groupId as string));
      } else {
        rituals = await storage.getZkEngagementRituals();
      }
      
      res.json(rituals);
    } catch (error) {
      console.error("Error fetching engagement rituals:", error);
      res.status(500).json({ message: "Failed to fetch engagement rituals" });
    }
  });
  
  // Engagement verification endpoint
  app.post('/api/zk/verify-engagement', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      // Import the ZK engagement service
      const { completeEngagementVerification } = await import('./zkEngagementService');
      
      const schema = z.object({
        identityId: z.number().or(z.string().transform(val => parseInt(val))),
        ritualId: z.number().or(z.string().transform(val => parseInt(val))),
        targetType: z.enum(['operation', 'development']),
        targetId: z.number().or(z.string().transform(val => parseInt(val))),
        challengeResponse: z.string().optional()
      });
      
      const { 
        identityId, 
        ritualId, 
        targetType,
        targetId,
        challengeResponse
      } = schema.parse(req.body);
      
      // Get the identity to verify it belongs to the user
      const identity = await storage.getZkIdentity(identityId);
      if (!identity || identity.userId !== req.user.id) {
        return res.status(403).json({ message: "You don't have permission to use this identity" });
      }
      
      // Get the ritual to verify it exists
      const ritual = await storage.getZkEngagementRitual(ritualId);
      if (!ritual) {
        return res.status(404).json({ message: "Engagement ritual not found" });
      }
      
      // Get the target entity (field operation or development plan)
      let targetEntity;
      if (targetType === 'operation') {
        targetEntity = await storage.getFieldOperation(targetId);
      } else {
        targetEntity = await storage.getDevelopmentPlan(targetId);
      }
      
      if (!targetEntity) {
        return res.status(404).json({ 
          message: targetType === 'operation' 
            ? "Field operation not found" 
            : "Development plan not found" 
        });
      }
      
      // Verify target entity belongs to user's team
      const userTeamMember = await storage.getTeamMemberByUserId(req.user.id);
      if (!userTeamMember) {
        return res.status(403).json({ message: "You must be part of a team" });
      }
      
      if (targetEntity.teamMemberId !== userTeamMember.id) {
        return res.status(403).json({ 
          message: "You can only verify engagement for your own activities" 
        });
      }
      
      // Perform the full engagement verification flow
      const proofId = await completeEngagementVerification(
        identityId,
        ritualId,
        targetType,
        targetId,
        challengeResponse
      );
      
      if (!proofId) {
        return res.status(500).json({ message: "Failed to verify engagement" });
      }
      
      // Return the proof ID
      res.json({
        success: true,
        proofId,
        message: "Engagement verification successful"
      });
    } catch (error) {
      console.error("Error verifying engagement:", error);
      res.status(500).json({ message: "Failed to verify engagement" });
    }
  });
  
  // Proof submission management
  app.post('/api/zk/proofs', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      const schema = z.object({
        identityId: z.number().or(z.string().transform(val => parseInt(val))),
        ritualId: z.number().or(z.string().transform(val => parseInt(val))),
        signal: z.string().optional(),
        externalNullifier: z.string().optional()
      });
      
      const { identityId, ritualId, signal, externalNullifier } = schema.parse(req.body);
      
      // Get the identity to verify it belongs to the user
      const identity = await storage.getZkIdentity(identityId);
      
      if (!identity || identity.userId !== req.user.id) {
        return res.status(403).json({ message: "You can only submit proofs for your own identities" });
      }
      
      // Generate the proof
      const proof = await zkService.generateEngagementProof(
        identityId,
        ritualId,
        externalNullifier,
        signal
      );
      
      if (!proof) {
        return res.status(400).json({ message: "Failed to generate proof" });
      }
      
      // Get the ritual for logging
      const ritual = await storage.getZkEngagementRitual(ritualId);
      
      // Add operation log (without revealing the identity)
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Submitted engagement proof for ritual: ${ritual?.name || 'Unknown'}`,
        isAlert: false
      });
      
      // Return minimal information to preserve privacy
      res.status(201).json({
        id: proof.id,
        ritualId: proof.ritualId,
        verified: proof.verified,
        timestamp: proof.timestamp,
        message: "Proof submitted successfully"
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error submitting proof:", error);
      res.status(500).json({ message: "Failed to submit proof" });
    }
  });
  
  app.get('/api/zk/proofs', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const { ritualId, groupId } = req.query;
      
      // Get proofs with optional filtering
      let proofs;
      
      if (ritualId && !groupId) {
        proofs = await storage.getZkProofSubmissions(parseInt(ritualId as string));
      } else if (!ritualId && groupId) {
        proofs = await storage.getZkProofSubmissions(undefined, parseInt(groupId as string));
      } else if (ritualId && groupId) {
        proofs = await storage.getZkProofSubmissions(
          parseInt(ritualId as string),
          parseInt(groupId as string)
        );
      } else {
        proofs = await storage.getZkProofSubmissions();
      }
      
      res.json(proofs);
    } catch (error) {
      console.error("Error fetching proof submissions:", error);
      res.status(500).json({ message: "Failed to fetch proof submissions" });
    }
  });
  
  // Badge management
  app.post('/api/zk/badges', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const schema = z.object({
        name: z.string().min(1, "Badge name is required"),
        description: z.string().min(1, "Description is required"),
        ritualId: z.number().or(z.string().transform(val => parseInt(val))),
        imageUrl: z.string().optional(),
        requiredProofs: z.number().min(1).default(1),
        metadata: z.record(z.any()).optional()
      });
      
      const validData = schema.parse(req.body);
      
      // Create the badge with only the fields from our schema
      const badge = await zkService.createBadge({
        name: validData.name,
        description: validData.description,
        imageUrl: validData.imageUrl || "", // Use empty string instead of null
        ritualId: validData.ritualId || 0, // Use 0 as a fallback to prevent null
        requiredProofs: validData.requiredProofs,
        metadata: validData.metadata || {}, // Use empty object as fallback
        rarity: "COMMON" // Default rarity
      });
      
      // Get the ritual for logging if ritualId exists
      let ritualName = 'Unknown';
      if (badge.ritualId !== null && badge.ritualId !== undefined) {
        const ritual = await storage.getZkEngagementRitual(badge.ritualId);
        ritualName = ritual?.name || 'Unknown';
      }
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Created new badge: ${badge.name} for ritual ${ritualName}`,
        isAlert: false
      });
      
      res.status(201).json(badge);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating badge:", error);
      res.status(500).json({ message: "Failed to create badge" });
    }
  });
  
  app.get('/api/zk/badges', authenticate, async (req: Request, res: Response) => {
    try {
      const { ritualId } = req.query;
      
      // Get badges with optional ritual filtering
      let badges;
      
      if (ritualId) {
        badges = await storage.getZkBadges(parseInt(ritualId as string));
      } else {
        badges = await storage.getZkBadges();
      }
      
      res.json(badges);
    } catch (error) {
      console.error("Error fetching badges:", error);
      res.status(500).json({ message: "Failed to fetch badges" });
    }
  });
  
  // Badge awards management
  app.get('/api/zk/awards', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      const { userId, badgeId, publicOnly } = req.query;
      
      // If admin, allow querying any user's awards
      let queryUserId: number | undefined;
      
      if (userId && req.user.role === "Administrator") {
        queryUserId = parseInt(userId as string);
      } else {
        // Regular users can only see their own awards
        queryUserId = req.user.id;
      }
      
      // Get badge awards with filtering
      let awards = await storage.getZkBadgeAwards(
        queryUserId,
        badgeId ? parseInt(badgeId as string) : undefined
      );
      
      // Filter to public only if requested
      if (publicOnly === 'true' && req.user.role !== "Administrator") {
        awards = awards.filter(award => award.publiclyVisible);
      }
      
      res.json(awards);
    } catch (error) {
      console.error("Error fetching badge awards:", error);
      res.status(500).json({ message: "Failed to fetch badge awards" });
    }
  });
  
  app.patch('/api/zk/awards/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid award ID" });
      }
      
      // Get the award
      const award = await storage.getZkBadgeAward(id);
      if (!award) {
        return res.status(404).json({ message: "Badge award not found" });
      }
      
      // Users can only update their own awards, admins can update any
      if (award.userId !== req.user.id && req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const schema = z.object({
        publiclyVisible: z.boolean()
      });
      
      const { publiclyVisible } = schema.parse(req.body);
      
      // Update the award
      const updatedAward = await storage.updateZkBadgeAward(id, {
        publiclyVisible
      });
      
      res.json(updatedAward);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating badge award:", error);
      res.status(500).json({ message: "Failed to update badge award" });
    }
  });
  
  // Initialize honeypot service
  HoneypotService.initialize();

  // Apply path traversal protection middleware FIRST (before any other middleware)
  app.use(pathTraversalProtectionMiddleware);

  // Apply security middleware for all API routes
  app.use('/api', securityMiddleware);
  
  // Apply honeypot middleware for all routes (both API and non-API)
  app.use(honeypotMiddleware);
  
  // Apply CSRF protection middleware after session is initialized
  app.use(csrfProtectionMiddleware);
  
  // Add CSRF token to res.locals so it can be used in templates
  app.use((req, res, next) => {
    if (req.session) {
      res.locals.csrfToken = generateCsrfToken(req);
    }
    next();
  });
  
  // Register security trap routes (no authentication required)
  app.use('/api/security/traps', trapRoutes);
  
  // Serve the admin honeypot page
  app.get('/admin', (req, res) => {
    // Log the access attempt
    console.warn(`🍯 Admin honeypot page accessed from IP: ${req.ip}`);
    
    // Track in security monitor
    SecurityMonitorService.recordSecurityThreat({
      ipAddress: req.ip || 'unknown',
      userAgent: req.get('user-agent') || 'unknown',
      timestamp: new Date().toISOString(),
      threatType: 'ADMIN_PAGE_ACCESS',
      confidence: 0.75,
      details: 'Attempted to access fake admin login page',
      recommendations: [
        'Monitor this IP for login attempts',
        'Check for other suspicious activities from this IP'
      ],
      metadata: {
        path: '/admin',
        method: req.method,
        query: req.query,
        headers: req.headers
      }
    });
    
    // Serve a simple honeypot admin login page
    const fakeAdminPage = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Admin Login</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f4f4;
            margin: 0;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
          }
          .login-container {
            background-color: white;
            padding: 20px;
            border-radius: 5px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
            width: 300px;
          }
          h2 {
            text-align: center;
            color: #333;
          }
          input[type=text], input[type=password] {
            width: 100%;
            padding: 10px;
            margin: 8px 0;
            display: inline-block;
            border: 1px solid #ccc;
            border-radius: 4px;
            box-sizing: border-box;
          }
          button {
            background-color: #4CAF50;
            color: white;
            padding: 10px 15px;
            margin: 8px 0;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            width: 100%;
          }
          button:hover {
            background-color: #45a049;
          }
          .error {
            color: red;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="login-container">
          <h2>Administrator Login</h2>
          <form id="loginForm">
            <div>
              <label for="username">Username:</label>
              <input type="text" id="username" name="username" required>
            </div>
            <div>
              <label for="password">Password:</label>
              <input type="password" id="password" name="password" required>
            </div>
            <div class="error" id="errorMessage"></div>
            <button type="submit">Login</button>
          </form>
        </div>
        <script>
          document.getElementById('loginForm').addEventListener('submit', function(e) {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            // Send credentials to the honeypot endpoint
            fetch('/api/security/traps/admin/login', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ username, password })
            })
            .then(response => response.json())
            .then(data => {
              document.getElementById('errorMessage').textContent = data.message;
            })
            .catch(error => {
              document.getElementById('errorMessage').textContent = 'An error occurred. Please try again.';
            });
          });
        </script>
      </body>
      </html>
    `;
    
    res.setHeader('Content-Type', 'text/html');
    res.send(fakeAdminPage);
  });
  
  // Mount Project Management API routes
  app.use('/api/project-management', authenticate, projectManagementRoutes);
  console.log('Project Management API routes registered');
  
  // Mount Estimation & Sales API routes
  app.use('/api/estimation-sales', authenticate, estimationSalesRoutes);
  console.log('Estimation & Sales API routes registered');
  
  // Mount Security API routes
  app.use('/api/security', authenticate, securityRoutes);
  console.log('Advanced Security Monitoring API routes registered');

  return httpServer;
}
