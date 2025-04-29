/**
 * AI-Powered Risk Scoring Module
 * 
 * This module provides advanced machine learning-based risk scoring to identify
 * sophisticated attackers by analyzing multiple factors and detecting subtle patterns
 * even when they use techniques to mask their identity.
 */

import { Request } from 'express';
import { db } from './db';
import { sql } from 'drizzle-orm';
import { SecurityMonitorService } from './securityMonitorService';
import OpenAI from 'openai';

// Initialize OpenAI client
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface RiskFactor {
  name: string;
  score: number;
  weight: number;
  explanation: string;
}

interface RiskAssessment {
  id?: number;
  sessionId: string;
  ipAddress: string;
  timestamp: string;
  userId?: number;
  riskFactors: RiskFactor[];
  totalRiskScore: number;
  confidenceLevel: number;
  aiAnalysis?: string;
  recommendation: string;
  action: 'allow' | 'challenge' | 'block' | 'monitor';
}

/**
 * Calculate risk score using AI to analyze multiple security signals
 */
export async function calculateAiRiskScore(
  req: Request,
  securitySignals: any
): Promise<RiskAssessment> {
  const sessionId = req.session?.id || 'unknown';
  const userId = req.session?.userId;
  const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
  const timestamp = new Date().toISOString();
  
  // Extract all relevant signals
  const {
    browserFingerprint,
    headerProfile,
    behavioralProfile,
    contextualProfile,
    challengeResults,
    tlsFingerprint
  } = securitySignals;
  
  // Initialize risk factors
  const riskFactors: RiskFactor[] = [];
  
  // Browser fingerprint factors
  if (browserFingerprint) {
    // Suspicious browser properties
    if (browserFingerprint.anomalyScore > 70) {
      riskFactors.push({
        name: 'SuspiciousBrowserFingerprint',
        score: browserFingerprint.anomalyScore,
        weight: 0.7,
        explanation: 'Browser fingerprint contains suspicious or inconsistent properties'
      });
    }
    
    // Canvas/WebGL fingerprinting resistance
    if (browserFingerprint.canvas === 'blocked' || browserFingerprint.webgl === 'blocked') {
      riskFactors.push({
        name: 'FingerprintingResistance',
        score: 60,
        weight: 0.5,
        explanation: 'Client is actively blocking fingerprinting techniques'
      });
    }
  }
  
  // HTTP header factors
  if (headerProfile) {
    // Suspicious or missing headers
    if (headerProfile.anomalyScore > 60) {
      riskFactors.push({
        name: 'SuspiciousHeaders',
        score: headerProfile.anomalyScore,
        weight: 0.6,
        explanation: 'Request contains suspicious HTTP headers or is missing expected headers'
      });
    }
    
    // Known proxy/VPN headers
    const proxyHeaders = Object.keys(headerProfile.suspiciousHeaders || {})
      .filter(h => h.includes('proxy') || h.includes('forward'));
    
    if (proxyHeaders.length > 0) {
      riskFactors.push({
        name: 'ProxyDetected',
        score: 50,
        weight: 0.5,
        explanation: 'Request appears to be coming through a proxy or VPN'
      });
    }
  }
  
  // Behavioral factors
  if (behavioralProfile) {
    // Suspicious interaction patterns
    if (behavioralProfile.anomalyScore > 70) {
      riskFactors.push({
        name: 'AbnormalBehavior',
        score: behavioralProfile.anomalyScore,
        weight: 0.8,
        explanation: 'User behavior shows unusual patterns consistent with automation or script'
      });
    }
    
    // Form filling speed too fast
    if (behavioralProfile.formFillingSpeedAvg && behavioralProfile.formFillingSpeedAvg > 10) {
      riskFactors.push({
        name: 'SuperhumanFormFilling',
        score: 80,
        weight: 0.7,
        explanation: 'Form filling speed exceeds human capabilities'
      });
    }
  }
  
  // Contextual factors
  if (contextualProfile) {
    // Impossible travel
    if (contextualProfile.notes.some(note => note.includes('Impossible travel'))) {
      riskFactors.push({
        name: 'ImpossibleTravel',
        score: 90,
        weight: 0.9,
        explanation: 'Geolocation indicates physically impossible travel between login attempts'
      });
    }
    
    // Unusual access time
    if (contextualProfile.notes.some(note => note.includes('Unusual access time'))) {
      riskFactors.push({
        name: 'UnusualAccessTime',
        score: 60,
        weight: 0.5,
        explanation: 'Access occurring at unusual time compared to historical patterns'
      });
    }
    
    // Device switching
    if (contextualProfile.notes.some(note => note.includes('Unusual device'))) {
      riskFactors.push({
        name: 'DeviceSwitching',
        score: 50,
        weight: 0.6,
        explanation: 'User accessing from different device than usual'
      });
    }
  }
  
  // Challenge results
  if (challengeResults) {
    // Failed security challenges
    if (challengeResults.failedCount > 0) {
      riskFactors.push({
        name: 'FailedChallenges',
        score: 70 + (challengeResults.failedCount * 10),
        weight: 0.8,
        explanation: `Failed ${challengeResults.failedCount} security challenges`
      });
    }
    
    // Challenge solving timing anomalies
    if (challengeResults.timingAnomalies) {
      riskFactors.push({
        name: 'ChallengeTimingAnomalies',
        score: 60,
        weight: 0.7,
        explanation: 'Unusual timing patterns when solving security challenges'
      });
    }
  }
  
  // TLS fingerprinting
  if (tlsFingerprint) {
    // Known bad TLS fingerprint
    if (tlsFingerprint.notes.some(note => note.includes('automated tool'))) {
      riskFactors.push({
        name: 'AutomatedToolTlsFingerprint',
        score: 85,
        weight: 0.8,
        explanation: 'TLS fingerprint matches known automated tool'
      });
    }
    
    // Suspicious cipher suites
    if (tlsFingerprint.notes.some(note => note.includes('Small number of cipher suites'))) {
      riskFactors.push({
        name: 'SuspiciousCipherSuites',
        score: 70,
        weight: 0.6,
        explanation: 'Unusual TLS cipher suite configuration'
      });
    }
  }
  
  // Calculate weighted risk score
  let totalScore = 0;
  let totalWeight = 0;
  
  for (const factor of riskFactors) {
    totalScore += factor.score * factor.weight;
    totalWeight += factor.weight;
  }
  
  // Normalize to 0-100 scale
  const normalizedScore = totalWeight > 0 ? 
    Math.min(100, Math.round(totalScore / totalWeight)) : 0;
  
  // Determine confidence level based on amount of data available
  const confidenceLevel = Math.min(1.0, 0.3 + (riskFactors.length * 0.1));
  
  // Use AI to analyze the risk patterns
  let aiAnalysis = '';
  let recommendation = '';
  let action: 'allow' | 'challenge' | 'block' | 'monitor' = 'allow';
  
  try {
    // Query LLM for analysis if we have enough data
    if (riskFactors.length > 0 && process.env.OPENAI_API_KEY) {
      const analysisResponse = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are a cybersecurity expert specializing in detecting sophisticated attackers. 
              Given risk factors from a security system, analyze the likelihood of this being a legitimate user vs an attacker.
              Respond in JSON format with two fields: 'analysis' (2-3 sentences analyzing patterns) and 'recommendation' (what action to take).
              Possible recommendations: 'allow', 'challenge', 'block', or 'monitor'.
              This is a security system for a corporate zero-knowledge platform.`
          },
          {
            role: "user",
            content: `Risk factors detected:\n${riskFactors.map(f => 
              `- ${f.name} (Score: ${f.score}/100): ${f.explanation}`
            ).join('\n')}\n\nTotal weighted risk score: ${normalizedScore}/100\nConfidence: ${(confidenceLevel * 100).toFixed(1)}%`
          }
        ],
        response_format: { type: "json_object" }
      });
      
      // Parse the response
      const analysis = JSON.parse(analysisResponse.choices[0].message.content);
      aiAnalysis = analysis.analysis;
      
      // Set the recommendation and action
      recommendation = analysis.recommendation;
      switch (recommendation.toLowerCase()) {
        case 'block':
          action = 'block';
          break;
        case 'challenge':
          action = 'challenge';
          break;
        case 'monitor':
          action = 'monitor';
          break;
        default:
          action = 'allow';
      }
    } else {
      // Fallback without AI
      if (normalizedScore >= 80) {
        action = 'block';
        recommendation = 'Block this session due to high risk score';
      } else if (normalizedScore >= 60) {
        action = 'challenge';
        recommendation = 'Issue additional security challenges to verify identity';
      } else if (normalizedScore >= 40) {
        action = 'monitor';
        recommendation = 'Allow but monitor closely for suspicious activities';
      } else {
        action = 'allow';
        recommendation = 'Allow access as risk level is low';
      }
    }
  } catch (error) {
    console.error('Error getting AI analysis:', error);
    
    // Fallback logic without AI
    if (normalizedScore >= 80) {
      action = 'block';
      recommendation = 'Block this session due to high risk score';
    } else if (normalizedScore >= 60) {
      action = 'challenge';
      recommendation = 'Issue additional security challenges to verify identity';
    } else if (normalizedScore >= 40) {
      action = 'monitor';
      recommendation = 'Allow but monitor closely for suspicious activities';
    } else {
      action = 'allow';
      recommendation = 'Allow access as risk level is low';
    }
  }
  
  // Create the risk assessment
  const assessment: RiskAssessment = {
    sessionId,
    ipAddress,
    timestamp,
    userId,
    riskFactors,
    totalRiskScore: normalizedScore,
    confidenceLevel,
    aiAnalysis,
    recommendation,
    action
  };
  
  // Store the assessment
  await storeRiskAssessment(assessment);
  
  // For high risk scores, notify security monitoring
  if (normalizedScore >= 70) {
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress,
      userAgent: req.headers['user-agent'] || 'unknown',
      timestamp,
      threatType: 'AI_RISK_ASSESSMENT',
      confidence: confidenceLevel,
      details: `High risk activity detected (score: ${normalizedScore}/100)`,
      recommendations: [
        recommendation,
        'Review all activity from this session',
        'Consider implementing additional verification steps'
      ],
      metadata: {
        riskFactors,
        totalRiskScore: normalizedScore,
        aiAnalysis,
        action
      }
    });
  }
  
  return assessment;
}

/**
 * Store a risk assessment in the database
 */
async function storeRiskAssessment(assessment: RiskAssessment): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO risk_assessments (
        session_id,
        ip_address,
        timestamp,
        user_id,
        risk_factors,
        total_risk_score,
        confidence_level,
        ai_analysis,
        recommendation,
        action
      ) VALUES (
        ${assessment.sessionId},
        ${assessment.ipAddress},
        ${assessment.timestamp},
        ${assessment.userId || null},
        ${JSON.stringify(assessment.riskFactors)},
        ${assessment.totalRiskScore},
        ${assessment.confidenceLevel},
        ${assessment.aiAnalysis || null},
        ${assessment.recommendation},
        ${assessment.action}
      )
    `);
    
    console.log(`Stored risk assessment for session ${assessment.sessionId} with score ${assessment.totalRiskScore}/100`);
  } catch (error) {
    console.error('Error storing risk assessment:', error);
  }
}

/**
 * Create necessary database tables for AI risk scoring
 */
export async function createAiRiskScoringTables(): Promise<void> {
  try {
    // Create risk_assessments table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS risk_assessments (
        id SERIAL PRIMARY KEY,
        session_id TEXT NOT NULL,
        ip_address TEXT NOT NULL,
        timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
        user_id INTEGER,
        risk_factors JSONB NOT NULL,
        total_risk_score INTEGER NOT NULL,
        confidence_level FLOAT NOT NULL,
        ai_analysis TEXT,
        recommendation TEXT NOT NULL,
        action TEXT NOT NULL)
    `);
    
    console.log('AI risk scoring tables created or verified');
  } catch (error) {
    console.error('Error creating AI risk scoring tables:', error);
  }
}

/**
 * Get historical risk assessments for a user
 */
export async function getUserRiskHistory(userId: number): Promise<any[]> {
  try {
    const result = await db.execute(sql`
      SELECT *
      FROM risk_assessments
      WHERE user_id = ${userId}
      ORDER BY timestamp DESC
      LIMIT 10
    `);
    
    return result.rows || [];
  } catch (error) {
    console.error('Error getting user risk history:', error);
    return [];
  }
}

/**
 * Get risk assessments for an IP address
 */
export async function getIpRiskHistory(ipAddress: string): Promise<any[]> {
  try {
    const result = await db.execute(sql`
      SELECT *
      FROM risk_assessments
      WHERE ip_address = ${ipAddress}
      ORDER BY timestamp DESC
      LIMIT 10
    `);
    
    return result.rows || [];
  } catch (error) {
    console.error('Error getting IP risk history:', error);
    return [];
  }
}
