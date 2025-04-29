/**
 * Advanced Security Integration Module
 * 
 * This module provides integration of all advanced security features including
 * browser fingerprinting, behavioral analysis, challenge-based detection,
 * contextual analysis, header analysis, TLS fingerprinting, and AI-powered risk scoring.
 */

import { Express, Request, Response, NextFunction } from 'express';
import { createSecurityFingerprintTables } from './advancedSecurityFingerprinting';
import { createBehavioralAnalysisTables } from './behavioralAnalysis';
import { createChallengeDetectionTables, challengeMiddleware } from './challengeDetection';
import { createContextualAnalysisTables } from './contextualAnalysis';
import { createHeaderAnalysisTables } from './headerAnalysis';
import { createTlsFingerprintingTables } from './tlsFingerprinting';
import { createAiRiskScoringTables } from './aiRiskScoring';
import { analyzeHeaders } from './headerAnalysis';
import { analyzeRequestContext } from './contextualAnalysis';
import { processBehavioralData } from './behavioralAnalysis';
import { verifyChallengeResponse } from './challengeDetection';
import { calculateAiRiskScore } from './aiRiskScoring';
import { processFingerprintChallengeResponse } from './advancedSecurityFingerprinting';
import { db } from './db';
import { sql } from 'drizzle-orm';

/**
 * Initialize all advanced security tables
 */
export async function initializeAdvancedSecurityTables(): Promise<void> {
  try {
    // Create tables for all security modules
    await createSecurityFingerprintTables();
    await createBehavioralAnalysisTables();
    await createChallengeDetectionTables();
    await createContextualAnalysisTables();
    await createHeaderAnalysisTables();
    await createTlsFingerprintingTables();
    await createAiRiskScoringTables();
    
    console.log('All advanced security tables initialized successfully');
  } catch (error) {
    console.error('Error initializing advanced security tables:', error);
  }
}

/**
 * Register advanced security routes and middleware
 */
export function registerAdvancedSecurityRoutes(app: Express): void {
  try {
    // Apply challenge middleware to detect and challenge suspicious requests
    app.use(challengeMiddleware);
    
    // Verify challenge responses
    app.post('/api/security/verify-challenge', async (req, res) => {
      try {
        const { token, response } = req.body;
        
        if (!token || !response) {
          return res.status(400).json({ 
            success: false, 
            message: 'Missing token or response' 
          });
        }
        
        const success = await verifyChallengeResponse(token, response);
        
        if (success) {
          // Mark that this session has passed a challenge
          if (req.session) {
            req.session.challengePassed = true;
            req.session.challengePassedAt = Date.now();
          }
          
          return res.json({ 
            success: true, 
            message: 'Challenge verified successfully' 
          });
        } else {
          return res.status(400).json({ 
            success: false, 
            message: 'Challenge verification failed' 
          });
        }
      } catch (error) {
        console.error('Error verifying challenge:', error);
        return res.status(500).json({ 
          success: false, 
          message: 'An error occurred while verifying the challenge' 
        });
      }
    });
    
    // Process browser fingerprint data
    app.post('/api/security/fingerprint', async (req, res) => {
      try {
        const { fingerprint } = req.body;
        
        if (!fingerprint) {
          return res.status(400).json({ 
            success: false, 
            message: 'Missing fingerprint data' 
          });
        }
        
        // Process the fingerprint data
        const fingerprintResult = await processFingerprintChallengeResponse(req, req.body);
        
        // Also analyze headers for this request
        const headerProfile = await analyzeHeaders(req);
        
        // Analyze contextual factors
        const contextProfile = await analyzeRequestContext(req, {
          timezone: fingerprint.timezone,
          timezoneOffset: fingerprint.timezoneOffset,
          screenResolution: fingerprint.screenResolution
        });
        
        // Return a success response
        return res.json({ 
          success: true, 
          message: 'Fingerprint processed successfully',
          fingerprintId: fingerprintResult.fingerprintHash,
          headerId: headerProfile.headerFingerprint
        });
      } catch (error) {
        console.error('Error processing fingerprint:', error);
        return res.status(500).json({ 
          success: false, 
          message: 'An error occurred while processing the fingerprint' 
        });
      }
    });
    
    // Process behavioral data
    app.post('/api/security/behavior', async (req, res) => {
      try {
        const behaviorData = req.body;
        
        if (!behaviorData) {
          return res.status(400).json({ 
            success: false, 
            message: 'Missing behavior data' 
          });
        }
        
        // Process the behavior data
        const behaviorProfile = await processBehavioralData(req, behaviorData);
        
        // Return a success response
        return res.json({ 
          success: true, 
          message: 'Behavior data processed successfully',
          anomalyScore: behaviorProfile.anomalyScore
        });
      } catch (error) {
        console.error('Error processing behavior data:', error);
        return res.status(500).json({ 
          success: false, 
          message: 'An error occurred while processing behavior data' 
        });
      }
    });
    
    // Process contextual data
    app.post('/api/security/context', async (req, res) => {
      try {
        const contextData = req.body;
        
        if (!contextData) {
          return res.status(400).json({ 
            success: false, 
            message: 'Missing context data' 
          });
        }
        
        // Analyze contextual factors
        const contextProfile = await analyzeRequestContext(req, contextData);
        
        // Return a success response
        return res.json({ 
          success: true, 
          message: 'Context data processed successfully',
          anomalyScore: contextProfile.anomalyScore
        });
      } catch (error) {
        console.error('Error processing context data:', error);
        return res.status(500).json({ 
          success: false, 
          message: 'An error occurred while processing context data' 
        });
      }
    });
    
    // Endpoint to get full risk assessment
    app.post('/api/security/assess-risk', async (req, res) => {
      try {
        // Collect all security signals
        const securitySignals = {
          browserFingerprint: req.body.browserFingerprint,
          headerProfile: await analyzeHeaders(req),
          behavioralProfile: req.body.behavioralData ? 
            await processBehavioralData(req, req.body.behavioralData) : undefined,
          contextualProfile: await analyzeRequestContext(req, req.body.contextData),
          challengeResults: req.body.challengeResults,
          tlsFingerprint: req.body.tlsFingerprint
        };
        
        // Calculate risk score using AI
        const riskAssessment = await calculateAiRiskScore(req, securitySignals);
        
        // Determine action based on risk assessment
        let responseData: any = {
          riskScore: riskAssessment.totalRiskScore,
          confidenceLevel: riskAssessment.confidenceLevel,
          recommendation: riskAssessment.recommendation,
          action: riskAssessment.action
        };
        
        // If admin user, include more detailed information
        if (req.user?.role === 'Administrator') {
          responseData.fullAssessment = riskAssessment;
        }
        
        // Return the assessment
        return res.json(responseData);
      } catch (error) {
        console.error('Error during risk assessment:', error);
        return res.status(500).json({ 
          message: 'An error occurred during risk assessment' 
        });
      }
    });
    
    // Admin route to get risk assessment data
    app.get('/api/security/risk-data', async (req: any, res) => {
      try {
        // Check if user is admin
        if (!req.user || req.user.role !== 'Administrator') {
          return res.status(403).json({ message: 'Unauthorized' });
        }
        
        // Get risk assessment data
        const ipFilter = req.query.ip;
        const userIdFilter = req.query.userId ? parseInt(req.query.userId as string) : undefined;
        
        let query = sql`
          SELECT * FROM risk_assessments
          WHERE 1=1
        `;
        
        if (ipFilter) {
          query = sql`${query} AND ip_address = ${ipFilter}`;
        }
        
        if (userIdFilter) {
          query = sql`${query} AND user_id = ${userIdFilter}`;
        }
        
        query = sql`${query} ORDER BY timestamp DESC LIMIT 100`;
        
        const result = await db.execute(query);
        
        return res.json(result.rows || []);
      } catch (error) {
        console.error('Error fetching risk data:', error);
        return res.status(500).json({ 
          message: 'An error occurred while fetching risk data' 
        });
      }
    });
    
    // Generate and inject client-side security code
    app.use((req: Request, res: Response, next: NextFunction) => {
      // Skip for Vite HMR requests, WebSocket connections, and module scripts
      if (req.path.includes('/@vite/') || 
          req.path.includes('/@fs/') || 
          req.path.includes('/@react-refresh') || 
          req.path.includes('/node_modules/') ||
          req.path === '/ws' ||
          req.path.endsWith('.js') ||
          req.path.endsWith('.ts') ||
          req.path.endsWith('.tsx') ||
          req.path.endsWith('.jsx') ||
          req.path.endsWith('.css')) {
        return next();
      }

      // Only inject into HTML responses
      const contentType = res.get('Content-Type') || '';
      if (!contentType.includes('text/html')) {
        return next();
      }
      
      // Keep track of the original send method
      const originalSend = res.send;
      
      // Override send method
      res.send = function(body: any) {
        // Only modify string responses (HTML)
        if (typeof body === 'string' && body.includes('</head>')) {
          // Generate client-side security code
          const securityCode = generateClientSecurityCode();
          
          // Add CSRF token meta tag
          const csrfToken = req.session?.csrfToken || '';
          const csrfMeta = `<meta name="csrf-token" content="${csrfToken}">\n`;
          
          // Inject the security code before the closing head tag
          body = body.replace('</head>', `${csrfMeta}<script>${securityCode}</script>\n</head>`);
        }
        
        // Call the original send method
        return originalSend.call(this, body);
      };
      
      next();
    });
    
    console.log('Advanced security routes registered');
  } catch (error) {
    console.error('Error registering advanced security routes:', error);
  }
}

/**
 * Generate client-side security code that combines all security modules
 */
function generateClientSecurityCode(): string {
  // Import code generators from each module
  const { generateClientFingerprintingCode } = require('./advancedSecurityFingerprinting');
  const { generateBehaviorTrackingCode } = require('./behavioralAnalysis');
  const { generateChallengeClientCode } = require('./challengeDetection');
  const { generateContextTrackingCode } = require('./contextualAnalysis');
  
  // Combine all client-side code
  return `
    // Advanced Security Client Code - Combined Module
    ${generateClientFingerprintingCode()}
    ${generateBehaviorTrackingCode()}
    ${generateChallengeClientCode()}
    ${generateContextTrackingCode()}
  `;
}

/**
 * Example middleware to integrate risk assessment into the request pipeline
 */
export function riskAssessmentMiddleware(req: Request, res: Response, next: NextFunction) {
  // Skip for certain paths
  if (req.path.startsWith('/static') || 
      req.path.startsWith('/api/security/') || 
      req.path === '/favicon.ico' ||
      req.path === '/ws' ||
      req.path === '/') {
    return next();
  }
  
  // Perform immediate header analysis
  analyzeHeaders(req)
    .then(headerProfile => {
      // If very high risk headers, take action immediately
      if (headerProfile.anomalyScore > 90) {
        // Logging for demonstration - in production, would block or challenge
        console.warn(`Blocking high-risk request: ${req.path} (header score: ${headerProfile.anomalyScore})`);
        return res.status(403).json({ message: 'Access denied due to security policy' });
      }
      
      // For medium risk, gather more data before deciding
      if (headerProfile.anomalyScore > 70) {
        analyzeRequestContext(req, {})
          .then(contextProfile => {
            // If both header and context are suspicious, block or challenge
            if (contextProfile.anomalyScore > 60) {
              console.warn(`Challenging suspicious request: ${req.path} (combined score: ${(headerProfile.anomalyScore + contextProfile.anomalyScore)/2})`);
              // In production would issue a challenge here
            }
            next();
          })
          .catch(error => {
            console.error('Error in context analysis:', error);
            next();
          });
      } else {
        // Low risk, allow the request
        next();
      }
    })
    .catch(error => {
      console.error('Error in header analysis:', error);
      next();
    });
}

/**
 * Helper function to get all security data for a session or IP
 */
export async function getSecurityProfile(identifier: { sessionId?: string, ipAddress?: string }): Promise<any> {
  try {
    const { sessionId, ipAddress } = identifier;
    let whereClause = '';
    let params: any[] = [];
    
    if (sessionId) {
      whereClause = 'session_id = $1';
      params.push(sessionId);
    } else if (ipAddress) {
      whereClause = 'ip_address = $1';
      params.push(ipAddress);
    } else {
      throw new Error('Either sessionId or ipAddress must be provided');
    }
    
    // Get fingerprinting data
    const fingerprintQuery = await db.execute(sql`
      SELECT * FROM security_fingerprints
      WHERE ${sql.raw(whereClause)}
      ORDER BY timestamp DESC LIMIT 1
    `, params);
    
    // Get behavioral data
    const behaviorQuery = await db.execute(sql`
      SELECT * FROM behavioral_profiles
      WHERE ${sql.raw(whereClause)}
      ORDER BY timestamp DESC LIMIT 1
    `, params);
    
    // Get contextual data
    const contextQuery = await db.execute(sql`
      SELECT * FROM contextual_profiles
      WHERE ${sql.raw(whereClause)}
      ORDER BY timestamp DESC LIMIT 1
    `, params);
    
    // Get header data
    const headerQuery = await db.execute(sql`
      SELECT * FROM header_profiles
      WHERE ${sql.raw(whereClause)}
      ORDER BY timestamp DESC LIMIT 1
    `, params);
    
    // Get risk assessment
    const riskQuery = await db.execute(sql`
      SELECT * FROM risk_assessments
      WHERE ${sql.raw(whereClause)}
      ORDER BY timestamp DESC LIMIT 1
    `, params);
    
    // Combine all data
    return {
      fingerprint: fingerprintQuery.rows?.[0],
      behavior: behaviorQuery.rows?.[0],
      context: contextQuery.rows?.[0],
      headers: headerQuery.rows?.[0],
      riskAssessment: riskQuery.rows?.[0]
    };
  } catch (error) {
    console.error('Error getting security profile:', error);
    return {};
  }
}
