/**
 * Security API Routes
 * 
 * This file defines the API routes for security monitoring, threat detection,
 * and security-related operations.
 */

import { Router } from 'express';
import { z } from 'zod';
import { storage } from '../../storage';
import { SecurityMonitorService, EnhancedThreat } from '../../securityMonitorService';
import { isAuthenticated } from '../../middleware/auth';

const router = Router();

// Get all security threats (admin only)
router.get('/threats', isAuthenticated, async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Administrator") {
      return res.status(403).json({ message: "Operation not permitted" });
    }
    
    // Get all security threats from storage
    const threats = await storage.getSecurityThreats();
    
    // Analytics about threats
    const analytics = {
      totalAttempts: threats.length,
      highRiskCount: threats.filter(a => (a.threatScore || 0) > 70).length,
      mediumRiskCount: threats.filter(a => (a.threatScore || 0) > 40 && (a.threatScore || 0) <= 70).length,
      lowRiskCount: threats.filter(a => (a.threatScore || 0) <= 40).length,
      blockedIPs: threats.filter(a => a.blockedStatus === 'temporary' || a.blockedStatus === 'permanent').length,
      uniqueIPs: new Set(threats.map(a => a.ipAddress)).size,
      mostActiveIP: getMostFrequentValue(threats.map(a => a.ipAddress)),
      mostCommonPattern: getMostFrequentValue(threats.map(a => a.patternAnalysis).filter(Boolean) as string[]),
      lastUpdated: new Date().toISOString()
    };
    
    res.json({
      threats,
      analytics
    });
  } catch (error) {
    console.error("Error fetching security threats:", error);
    res.status(500).json({ message: "Failed to fetch security threat data" });
  }
});

// Update threat blocked status (admin only)
router.patch('/threats/block', isAuthenticated, async (req, res) => {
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
    
    // Update all threats with this IP address
    await storage.updateSecurityThreatByIp(ipAddress, blockedStatus);
    
    // Add operation log
    await storage.addOperationLog({
      operatorId: req.user.id,
      message: `IP ${ipAddress} ${blockedStatus === 'none' ? 'unblocked' : `blocked (${blockedStatus})`}`,
      isAlert: blockedStatus !== 'none'
    });
    
    res.json({ 
      success: true, 
      message: `Updated block status to '${blockedStatus}' for IP ${ipAddress}` 
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.errors[0].message });
    }
    console.error("Error updating threat block status:", error);
    res.status(500).json({ message: "Failed to update threat block status" });
  }
});

// Manually analyze API activity with AI (admin only)
router.post('/analyze', isAuthenticated, async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Administrator") {
      return res.status(403).json({ message: "Operation not permitted" });
    }
    
    const schema = z.object({
      dataToAnalyze: z.record(z.any()).or(z.array(z.any())),
      ipAddress: z.string().optional(),
      userId: z.number().optional(),
    });
    
    const { dataToAnalyze, ipAddress, userId } = schema.parse(req.body);
    
    // Use AI to analyze the provided data
    const aiAnalysis = await SecurityMonitorService.analyzeWithAI(dataToAnalyze);
    
    if (!aiAnalysis) {
      return res.json({ 
        message: "No significant threats detected",
        threatDetected: false
      });
    }
    
    // Record the detected threat
    await SecurityMonitorService.recordSecurityThreat({
      ...aiAnalysis,
      ipAddress: ipAddress || req.ip || 'manual-analysis',
      userAgent: 'Manual Security Analysis',
      headers: { 'analyzed-by': req.user.id.toString() }
    });
    
    // Add operation log for the analysis
    await storage.addOperationLog({
      operatorId: req.user.id,
      message: `AI security analysis detected ${aiAnalysis.threatType} threat: ${aiAnalysis.details}`,
      isAlert: aiAnalysis.confidence > 0.7
    });
    
    res.json({
      threatDetected: true,
      analysis: aiAnalysis
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.errors[0].message });
    }
    console.error("Error performing AI security analysis:", error);
    res.status(500).json({ message: "Failed to perform security analysis" });
  }
});

// Get security statistics and metrics (admin only)
router.get('/metrics', isAuthenticated, async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Administrator") {
      return res.status(403).json({ message: "Operation not permitted" });
    }
    
    // Get all threats for analysis
    const threats = await storage.getSecurityThreats();
    
    // Calculate time-based metrics
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const threatsToday = threats.filter(t => new Date(t.timestamp) > oneDayAgo);
    const threatsThisWeek = threats.filter(t => new Date(t.timestamp) > oneWeekAgo);
    
    // Calculate threat metrics
    const threatMetrics = {
      total: threats.length,
      today: threatsToday.length,
      thisWeek: threatsThisWeek.length,
      byType: {
        highRisk: threats.filter(t => (t.threatScore || 0) > 70).length,
        mediumRisk: threats.filter(t => (t.threatScore || 0) > 40 && (t.threatScore || 0) <= 70).length,
        lowRisk: threats.filter(t => (t.threatScore || 0) <= 40).length
      },
      blockedIPs: threats.filter(t => t.blockedStatus === 'temporary' || t.blockedStatus === 'permanent').length,
      uniqueIPs: new Set(threats.map(t => t.ipAddress)).size,
      // Calculate trends (percentage change)
      trends: {
        daily: calculateTrend(threats, 1),
        weekly: calculateTrend(threats, 7)
      }
    };
    
    res.json(threatMetrics);
  } catch (error) {
    console.error("Error fetching security metrics:", error);
    res.status(500).json({ message: "Failed to fetch security metrics" });
  }
});

// Helper function to get the most frequent value in an array
function getMostFrequentValue(arr: string[]): string {
  if (!arr.length) return "No data available";
  
  const frequency: Record<string, number> = {};
  let maxFreq = 0;
  let mostFrequent = arr[0];
  
  arr.forEach(val => {
    frequency[val] = (frequency[val] || 0) + 1;
    if (frequency[val] > maxFreq) {
      maxFreq = frequency[val];
      mostFrequent = val;
    }
  });
  
  return mostFrequent;
}

// Helper function to calculate trend (percentage change)
function calculateTrend(threats: any[], days: number): number {
  const now = new Date();
  const periodAgo = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const previousPeriod = new Date(periodAgo.getTime() - days * 24 * 60 * 60 * 1000);
  
  const currentPeriodCount = threats.filter(t => new Date(t.timestamp) >= periodAgo).length;
  const previousPeriodCount = threats.filter(t => new Date(t.timestamp) >= previousPeriod && new Date(t.timestamp) < periodAgo).length;
  
  if (previousPeriodCount === 0) return currentPeriodCount > 0 ? 100 : 0;
  
  return Math.round(((currentPeriodCount - previousPeriodCount) / previousPeriodCount) * 100);
}

export default router;
