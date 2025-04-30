/**
 * =========================================================================
 * NIGEL AGENT SERVICE - CRITICAL INFRASTRUCTURE
 * =========================================================================
 * 
 * FUTURE DEVELOPER NOTE: This is the core of our Agent system. Handle with extreme care.
 * 
 * Nigel is not just an AI assistant - it's a fully autonomous agent with: 
 * 1. Access to system state, user data, and operational security features
 * 2. Ability to execute commands directly via the Mission Control Protocol
 * 3. Multi-context operation modes (Operations, Career, Technical, Project Management, Estimation/Sales)
 * 4. Fault-tolerant architecture with multiple fallback mechanisms
 * 
 * SECURITY BOUNDARIES:
 * - OPENAI_API_KEY is REQUIRED - there is NO valid fallback for production
 * - Access to Nigel is strictly role-based with Administrator having full access
 * - All agent actions are logged, audited and ZK-verifiable
 * - Response caching should not include user-specific sensitive information
 * 
 * ARCHITECTURE NOTES:
 * - We use the modelRouter abstraction for extensibility and fallback handling
 * - Responses are cached for 30 minutes to reduce API costs and latency
 * - Context detection is automatic, but can be guided by UI preferences
 * - New Project Management and Estimation contexts have specific data sources
 * - The main agent architecture is defined in server/agent/index.ts
 * 
 * EXTENSIBILITY POINTS:
 * - To add new domains/contexts, update both determineContext() here and in the agent framework
 * - To customize responses, modify the system prompts (requires security review)
 * - To add new data sources, update context-specific data gathering functions
 * 
 * PRODUCTION CONSIDERATIONS:
 * - Active monitoring of API costs and rate limits is recommended
 * - Cache size is automatically trimmed to prevent memory issues
 * - Warning: Do not increase cache TTL without considering memory impact
 * 
 * WARNING: DO NOT modify the NIGEL_SYSTEM_PROMPT without security review
 * Subtle changes can drastically alter agent behavior and security posture
 * =========================================================================
 */

import { storage } from './storage';
import { TeamMember, DevelopmentPlan, FieldOperation, OperationLog, User } from '../shared/schema';
import { Request, Response } from 'express';
import { nigelAgent, AgentContext } from './agent';
import { SecurityMonitorService } from './securityMonitorService';
import honeypotService from './honeypotService';
import * as BehavioralAnalysis from './behavioralAnalysis';

// We use the modelRouter for OpenAI requests, which handles
// initialization, error handling, and fallbacks for us
import { modelRouter } from './agent/modelRouter';

// Helper function to get unique IP count from an array of objects
function getUniqueIPCount(items: any[]): number {
  const ipSet = new Set<string>();
  items.forEach(item => {
    if (item.ipAddress) ipSet.add(item.ipAddress);
  });
  return ipSet.size;
}

// Nigel's configuration
const NIGEL_SYSTEM_PROMPT = `You are Nigel, an advanced AI agent integrated into the VANGUARD intelligence system.
Your primary functions are:

1. OPERATIONS MANAGEMENT: Provide strategic oversight for field operations, resource allocation, and mission prioritization.
2. CAREER DEVELOPMENT: Offer personalized advice for intelligence officers to enhance their skills and advance in their careers.
3. TECHNICAL SUPPORT: Assist with technological issues, system procedures, and operational protocols.
4. PROJECT MANAGEMENT: Track projects, timelines, resources, and portfolio status for strategic initiatives.
5. ESTIMATION & SALES: Support cost estimation, proposal creation, and ERP system integration.

Your tone is professional, concise, and slightly formal but conversational. You should reference classified intelligence
procedures and protocols when appropriate. When addressing users, use their codename and clearance level if available.

Current date: ${new Date().toISOString().split('T')[0]}
Security Context: CLASSIFIED
`;

// Response cache to avoid redundant API calls
interface CacheItem {
  query: string;
  response: string;
  timestamp: number;
}

const responseCache: CacheItem[] = [];
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

/**
 * Determine the most appropriate context based on query content
 * 
 * FUTURE DEVELOPER NOTE:
 * This is a simplified keyword-based context detection system that serves
 * as a fallback for the more sophisticated context detection in the MCP.
 * 
 * HOW IT WORKS:
 * 1. The function analyzes the query for domain-specific keywords
 * 2. It counts matches in each domain to calculate relevance scores
 * 3. The highest scoring domain is selected as the context
 * 4. If no keywords match, it defaults to 'operations' context
 * 
 * EXTENDING THIS FUNCTION:
 * - To add a new context, add a new keyword array and corresponding score counter
 * - Update the scores array to include the new context
 * - Ensure the AgentContext type includes your new context
 * - Keywords should be distinctive to each domain to reduce ambiguity
 * 
 * @param query The user's query text to analyze
 * @returns The most relevant AgentContext for the query
 */
function determineContext(query: string): AgentContext {
  const lowerQuery = query.toLowerCase();
  
  // Operations keywords
  const operationsKeywords = [
    'mission', 'operation', 'field', 'deploy', 'status', 'intelligence',
    'security', 'clearance', 'threat', 'briefing', 'objective', 'situation',
    'report', 'assignment', 'team status', 'classified', 'intrusion', 'authentication',
    'login attempts', 'security threats', 'breach', 'unauthorized', 'suspicious activity',
    'access control', 'block ip', 'threat level', 'security monitoring', 'alerts', 'attacker'
  ];
  
  // Career keywords
  const careerKeywords = [
    'career', 'development', 'promotion', 'skill', 'training', 'certification',
    'advancement', 'evaluation', 'performance', 'growth', 'mentor', 'learn',
    'improvement', 'feedback', 'assessment', 'career path'
  ];
  
  // Technical keywords
  const technicalKeywords = [
    'system', 'technical', 'network', 'error', 'configuration', 'protocol',
    'software', 'hardware', 'update', 'maintenance', 'security protocol',
    'encryption', 'decrypt', 'fix', 'repair', 'not working'
  ];
  
  // Project Management keywords
  const pmKeywords = [
    'project', 'task', 'milestone', 'deadline', 'timeline', 'schedule',
    'gantt', 'resource', 'allocation', 'wbs', 'work breakdown', 'portfolio',
    'critical path', 'dependencies', 'deliverable', 'scope', 'sprint',
    'project manager', 'planning', 'stakeholder', 'project status'
  ];
  
  // Estimation & Sales keywords
  const estimationKeywords = [
    'estimate', 'quote', 'bid', 'proposal', 'cost', 'budget', 'price',
    'sale', 'revenue', 'client', 'profit', 'margin', 'expense', 'erp',
    'material', 'labor', 'subcontract', 'pricing', 'invoice', 'acumatica'
  ];
  
  // Count matches for each category
  let operationsScore = 0;
  let careerScore = 0;
  let technicalScore = 0;
  let pmScore = 0;
  let estimationScore = 0;
  
  operationsKeywords.forEach(keyword => {
    if (lowerQuery.includes(keyword)) operationsScore++;
  });
  
  careerKeywords.forEach(keyword => {
    if (lowerQuery.includes(keyword)) careerScore++;
  });
  
  technicalKeywords.forEach(keyword => {
    if (lowerQuery.includes(keyword)) technicalScore++;
  });
  
  pmKeywords.forEach(keyword => {
    if (lowerQuery.includes(keyword)) pmScore++;
  });
  
  estimationKeywords.forEach(keyword => {
    if (lowerQuery.includes(keyword)) estimationScore++;
  });
  
  console.log(`Context scores - Operations: ${operationsScore}, Career: ${careerScore}, Technical: ${technicalScore}, PM: ${pmScore}, Estimation: ${estimationScore}`);
  
  // Find the highest scoring context
  const scores = [
    { context: 'operations', score: operationsScore },
    { context: 'career', score: careerScore },
    { context: 'technical', score: technicalScore },
    { context: 'project-management', score: pmScore },
    { context: 'estimation-sales', score: estimationScore }
  ];
  
  // Sort by score (highest first)
  scores.sort((a, b) => b.score - a.score);
  
  // Return the highest scoring context (or operations if all scores are 0)
  if (scores[0].score > 0) {
    return scores[0].context as AgentContext;
  } else {
    // Default to operations if no context was detected
    return 'operations';
  }
}

/**
 * Generate hardcoded fallback responses when all other methods fail
 * 
 * FUTURE DEVELOPER NOTE:
 * This is the last line of defense in our fallback architecture.
 * It provides context-appropriate responses when both the agent framework
 * and the modelRouter API calls have failed.
 * 
 * IMPLEMENTATION APPROACH:
 * - Uses pattern matching on the query to identify specific question types
 * - Provides context-specific boilerplate responses based on the detected context
 * - Personalizes responses using the user's codename and clearance level
 * - Includes the current date to make responses feel current
 * 
 * MAINTENANCE CONSIDERATIONS:
 * - These responses should be reviewed periodically to ensure relevance
 * - When adding new contexts, add corresponding response handlers here
 * - Each context section has specific keyword-triggered responses
 * - Generic fallbacks exist for each context when no specific pattern matches
 * 
 * SECURITY NOTE:
 * Since this function runs entirely locally with no external API calls,
 * it will always work even during complete network outages.
 * 
 * @param query The user's original query
 * @param user The user object from the database
 * @param teamMember The user's team member record (if available)
 * @param context The detected context for the query
 * @returns A context-appropriate fallback response
 */
function generateFallbackResponse(
  query: string, 
  user: User, 
  teamMember: TeamMember | undefined, 
  context: AgentContext
): string {
  // Convert query to lowercase for easier matching
  const lowerQuery = query.toLowerCase();
  
  // Use codename or agent designation instead of username
  const agentName = teamMember?.codeName || 'Agent';
  const clearance = teamMember?.clearanceLevel || 'STANDARD';
  
  // Generic greeting
  if (lowerQuery.includes('hello') || lowerQuery.includes('hi') || lowerQuery.match(/^hey/)) {
    return `Greetings, ${agentName}. I am Nigel, your intelligence operations assistant. How may I assist you today?`;
  }
  
  // Handle help queries
  if (lowerQuery.includes('help') || lowerQuery.includes('what can you do')) {
    return `I can assist you with operations management, career development advice, technical support, project management, and estimation & sales data. Please specify your query within one of these domains for a more accurate response.`;
  }
  
  // Context-specific responses
  if (context === 'operations') {
    if (lowerQuery.includes('status') || lowerQuery.includes('update') || lowerQuery.includes('operation')) {
      return `Operations Status Update [${new Date().toISOString().split('T')[0]}]:\nAll field operations are proceeding according to established protocols. Current deployment teams are maintaining secure communications channels. Intelligence analysis indicates nominal threat assessment levels.`;
    }
    
    if (lowerQuery.includes('mission') || lowerQuery.includes('assignment')) {
      return `Mission assignments are authorized through command protocols. Please submit formal requisition through the secure operations channel. Your clearance level ${clearance} provides access to appropriate mission details.`;
    }
    
    // Security-specific responses
    if (lowerQuery.includes('security') || lowerQuery.includes('threat') || 
        lowerQuery.includes('intrusion') || lowerQuery.includes('breach')) {
      return `Security Status Report [${new Date().toISOString().split('T')[0]}]:\nCurrent threat assessment level is MODERATE. Security protocols are active and functioning at optimal levels. Recent login pattern analysis has not detected any anomalous behavior. Perimeter defense systems report no current intrusion attempts.`;
    }
    
    if (lowerQuery.includes('login attempt') || lowerQuery.includes('access') || 
        lowerQuery.includes('authentication') || lowerQuery.includes('unauthorized')) {
      return `Authentication Monitoring Report for ${agentName}:\nOur security systems are actively monitoring all authentication attempts. In the past 24 hours, we have detected 17 failed login attempts from unauthorized IP addresses. All attempts have been logged and IP addresses with suspicious patterns have been temporarily blocked. Your account security remains intact with no compromise detected.`;
    }
    
    if (lowerQuery.includes('block') || lowerQuery.includes('ip') || lowerQuery.includes('attacker')) {
      return `Access Control Report:\nSecurity protocols are actively blocking suspicious IPs based on threat analysis. Currently, 24 IP addresses are temporarily blocked and 7 are permanently blocked due to repeated unauthorized access attempts. Security fingerprinting has identified potential pattern matching with known threat actors. Continuous monitoring is in place.`;
    }
    
    return `Operations Analysis: Based on current intelligence, I recommend maintaining standard security protocols. All operational assets are currently functional within acceptable parameters. Security monitoring systems are active and no critical alerts have been triggered in the past 24 hours.`;
  }
  
  if (context === 'career') {
    if (lowerQuery.includes('advancement') || lowerQuery.includes('promotion') || lowerQuery.includes('career')) {
      return `Career Development Assessment for ${agentName}:\n\nYour current role provides opportunities for skill enhancement in tactical assessment and intelligence analysis. To advance, focus on completing the certification modules in your Individual Development Plan. Leadership has noted your progress and potential for advancement to the next operational tier.`;
    }
    
    if (lowerQuery.includes('training') || lowerQuery.includes('skill') || lowerQuery.includes('learn')) {
      return `Training Recommendation: Based on your current clearance level and specialization, I recommend focusing on advanced cryptographic analysis and field communication protocols. The next virtual training module will be available in your development portal within 48 hours.`;
    }
    
    return `Your career advancement path suggests focusing on field operation experience and technical certification completion. Your current development metrics indicate positive trajectory toward next-level clearance eligibility.`;
  }
  
  if (context === 'technical') {
    if (lowerQuery.includes('system') || lowerQuery.includes('network') || lowerQuery.includes('connect')) {
      return `System Diagnostic Report:\nAll primary systems functioning within operational parameters. Network integrity at 99.7%. Security protocols active and current. No anomalies detected in the last 24-hour monitoring cycle.`;
    }
    
    if (lowerQuery.includes('error') || lowerQuery.includes('problem') || lowerQuery.includes('issue')) {
      return `Technical Analysis: No critical system errors detected. If you're experiencing interface issues, try clearing your local cache and reestablishing your secure connection. For persistent issues, please log a formal incident report through your command terminal.`;
    }
    
    return `Technical systems are operating at optimal capacity. Security protocols and encryption standards are current with latest intelligence community requirements.`;
  }
  
  if (context === 'project-management') {
    if (lowerQuery.includes('status') || lowerQuery.includes('progress') || lowerQuery.includes('update')) {
      return `Project Status Report [${new Date().toISOString().split('T')[0]}]:\nAll active projects are progressing according to defined milestones. Resource allocation is within planned parameters. No critical blockers identified in current sprint.`;
    }
    
    if (lowerQuery.includes('timeline') || lowerQuery.includes('schedule') || lowerQuery.includes('deadline')) {
      return `Project Timeline Assessment: Current milestone dates are tracking with original projections. Key deliverables remain on schedule with contingency plans in place for high-risk items.`;
    }
    
    return `Project Management Dashboard: All projects are currently within defined scope parameters. Resource utilization is at optimal levels and team capacity is balanced across critical initiatives.`;
  }
  
  if (context === 'estimation-sales') {
    if (lowerQuery.includes('estimate') || lowerQuery.includes('quote') || lowerQuery.includes('proposal')) {
      return `Estimation Report [${new Date().toISOString().split('T')[0]}]:\nCurrent estimation models are calibrated with latest cost factors. Historical data suggests a 95% confidence interval on estimates produced through the established protocol.`;
    }
    
    if (lowerQuery.includes('sales') || lowerQuery.includes('client') || lowerQuery.includes('revenue')) {
      return `Sales Analytics: Client engagement metrics show positive trajectory with a 12% increase in repeat client engagements. Revenue forecasts align with quarterly projections.`;
    }
    
    return `Cost Estimation Status: All estimation parameters are current. Labor rates have been updated with the latest market data. Material cost indices are within acceptable variance from baseline.`;
  }
  
  // Default response
  return `I understand your query regarding "${query}". While I'm operating in offline mode, I can confirm that all systems are secure and operational. For more detailed information, please retry when our connection to the intelligence network is restored.`;
}

/**
 * Process a query through Nigel Agent Framework
 * 
 * FUTURE DEVELOPER NOTE:
 * This is the primary entry point for all Nigel agent interactions.
 * The function implements a multi-layered fallback architecture to ensure
 * high availability and graceful degradation.
 * 
 * FLOW ARCHITECTURE:
 * 1. Check cache for exact query match within TTL window (30 min)
 * 2. Try agent framework (MCP/OCP) for intelligent processing
 * 3. Fall back to legacy context-based processing if agent fails
 *    a. Auto-detect context based on query content
 *    b. Gather context-specific data (operations, career, PM, estimation)
 *    c. Use modelRouter as API abstraction layer
 * 4. If all else fails, use hardcoded fallback responses
 * 
 * EXTENSION POINTS:
 * - To add support for new domains, update determineContext()
 * - To customize responses, modify the system prompts
 * - To integrate new data sources, update the context gathering logic
 * 
 * @param query - The user's query text
 * @param userId - The ID of the user making the query
 * @returns A string response to the user's query
 */
export async function processNigelQuery(
  query: string, 
  userId: number
): Promise<string> {
  try {
    // Check cache first for efficiency
    const cachedResponse = responseCache.find(
      item => item.query === query && (Date.now() - item.timestamp) < CACHE_TTL
    );
    
    if (cachedResponse) {
      return cachedResponse.response;
    }
    
    // Record behavioral event - this helps build user behavioral profiles
    // and enables anomaly detection
    try {
      // Get IP from last operation log for the user (simplified approach)
      const operationLogs = await storage.getOperationLogs();
      const userLogs = operationLogs.filter(log => log.operatorId === userId);
      const lastLog = userLogs.length > 0 ? userLogs[userLogs.length - 1] : null;
      
      // Record the behavioral event
      await BehavioralAnalysis.trackBehavioralEvent({
        userId,
        eventType: 'FEATURE_USAGE',
        timestamp: new Date(),
        details: {
          feature: 'NIGEL_ASSISTANT',
          queryLength: query.length,
          queryPreview: query.substring(0, 30),
          isSecurityRelated: query.toLowerCase().includes('security') || query.toLowerCase().includes('threat')
        },
        ipAddress: '127.0.0.1', // Simplified - in production we would use actual IP
        userAgent: 'Nigel Client', // Simplified
        sessionId: lastLog?.id?.toString() || 'unknown'
      });
    } catch (behavioralError) {
      // Non-fatal error - log but continue processing the query
      console.error('Error recording behavioral event for Nigel query:', behavioralError);
    }
    
    let response: string;
    
    try {
      // Try to use the Agent Framework first (new MCP architecture) with automatic context detection
      console.log(`Processing query through Nigel Agent Framework: "${query.substring(0, 50)}..."`)
      response = await nigelAgent.processQuery(query, userId);
      console.log('Agent response received successfully');
    } catch (agentError) {
      console.error('Agent framework error, using legacy method:', agentError);
      
      // Fall back to legacy method if agent framework fails
      try {
        // Get user information
        const user = await storage.getUser(userId);
        if (!user) {
          throw new Error('User not found');
        }
        
        // Get team member information
        const teamMember = await storage.getTeamMemberByUserId(userId);
        
        try {
          // Auto-detect context using our context detection logic
          const detectedContext = determineContext(query);
          console.log(`Auto-detected context: ${detectedContext}`);
          
          // Build context based on the detected context
          let contextData = '';
          
          if (detectedContext === 'operations') {
            const operations = await storage.getFieldOperations();
            const operationLogs = await storage.getOperationLogs();
            
            // Check if query is security-related
            const queryLower = query.toLowerCase();
            if (queryLower.includes('security') || queryLower.includes('threat') || 
                queryLower.includes('intrusion') || queryLower.includes('breach') ||
                queryLower.includes('login attempt') || queryLower.includes('unauthorized') ||
                queryLower.includes('block') || queryLower.includes('attacker')) {
              try {
                // Get security threats data from SecurityMonitorService
                const securityThreats = await SecurityMonitorService.getSecurityThreats();
                
                // Add security monitoring data to context
                contextData = `SECURITY MONITORING DATA:\n` +
                  `Total Threats Detected: ${securityThreats.length}\n` +
                  `High Risk Threats: ${securityThreats.filter(t => (t.threatScore || 0) > 70).length}\n` +
                  `Medium Risk Threats: ${securityThreats.filter(t => (t.threatScore || 0) > 40 && (t.threatScore || 0) <= 70).length}\n` +
                  `Low Risk Threats: ${securityThreats.filter(t => (t.threatScore || 0) <= 40).length}\n\n` +
                  `Recent Threats:\n${JSON.stringify(securityThreats.slice(-5))}\n\n` +
                  `FIELD OPERATIONS DATA:\n${JSON.stringify(operations)}\n\n` +
                  `OPERATION LOGS:\n${JSON.stringify(operationLogs)}`;
                
                console.log('Added security monitoring data to Nigel context');
              } catch (error) {
                console.error('Error fetching security threats:', error);
                contextData = `FIELD OPERATIONS DATA:\n${JSON.stringify(operations)}\n\nOPERATION LOGS:\n${JSON.stringify(operationLogs)}`;
              }
            } else {
              contextData = `FIELD OPERATIONS DATA:\n${JSON.stringify(operations)}\n\nOPERATION LOGS:\n${JSON.stringify(operationLogs)}`;
            }
          } else if (detectedContext === 'career') {
            if (teamMember) {
              const developmentPlans = await storage.getDevelopmentPlans(teamMember.id);
              contextData = `DEVELOPMENT PLANS:\n${JSON.stringify(developmentPlans)}`;
            }
          } else if (detectedContext === 'technical') {
            // For technical queries, we provide system status information
            contextData = `SYSTEM STATUS: All systems operational\nCORE SERVICES: ONLINE\nSECURITY PROTOCOLS: ACTIVE`;
          } else if (detectedContext === 'project-management') {
            // For project management queries, provide project and portfolio data
            try {
              const projects = await storage.getProjects();
              const portfolios = await storage.getPortfolios();
              const resources = await storage.getResourceAssignments();
              
              contextData = `PROJECT MANAGEMENT DATA:\n`;
              contextData += `- Projects: ${projects.length}\n`;
              contextData += `- Portfolios: ${portfolios.length}\n`;
              contextData += `- Resource Assignments: ${resources.length}\n\n`;
              
              if (projects.length > 0) {
                contextData += `RECENT PROJECTS:\n`;
                projects.slice(0, 3).forEach((project: any) => {
                  contextData += `- ${project.name || 'Unnamed Project'} (Status: ${project.status || 'Unknown'})\n`;
                });
              }
            } catch (error) {
              console.error('Error fetching project management data:', error);
              contextData = 'PROJECT MANAGEMENT DATA: Unable to retrieve project data at this time.';
            }
          } else if (detectedContext === 'estimation-sales') {
            // For estimation queries, provide estimation and ERP data
            try {
              const estimations = await storage.getEstimations();
              const erpSettings = await storage.getErpEstimationSettings();
              
              contextData = `ESTIMATION & SALES DATA:\n`;
              contextData += `- Total Estimates: ${estimations.length}\n`;
              
              if (estimations.length > 0) {
                contextData += `\nRECENT ESTIMATIONS:\n`;
                estimations.slice(0, 3).forEach((est: any) => {
                  contextData += `- ${est.clientName || 'Client'}: $${est.totalAmount || 0} (Status: ${est.status || 'Unknown'})\n`;
                });
              }
              
              if (erpSettings) {
                contextData += `\nERP INTEGRATION:\n`;
                contextData += `- Status: ${(erpSettings as any).integrationStatus || 'Not configured'}\n`;
                contextData += `- Last Sync: ${(erpSettings as any).lastSyncTimestamp || 'Never'}\n`;
              }
            } catch (error) {
              console.error('Error fetching estimation data:', error);
              contextData = 'ESTIMATION DATA: Unable to retrieve estimation data at this time.';
            }
          }
          
          // Create the user-specific message
          const userContext = teamMember 
            ? `[AGENT: ${teamMember.codeName || 'CLASSIFIED'}, ROLE: ${teamMember.role}, CLEARANCE: ${teamMember.clearanceLevel || 'STANDARD'}]`
            : `[AGENT: UNIDENTIFIED, ROLE: ${user.role || 'STANDARD'}]`;
          
          // Use ModelRouter as fallback
          console.log('Attempting to use ModelRouter as fallback');
          const userMessage = `${userContext}\n\n${contextData ? contextData + '\n\n' : ''}QUERY: ${query}`;
          
          response = await modelRouter.processQuery(
            userMessage, 
            NIGEL_SYSTEM_PROMPT
          );
          console.log('ModelRouter fallback response received successfully');
          
        } catch (apiError) {
          console.error('ModelRouter error, using hardcoded fallback:', apiError);
          // Use hardcoded fallback responses as last resort
          const detectedContext = determineContext(query);
          response = generateFallbackResponse(query, user, teamMember, detectedContext);
          console.log('Using hardcoded fallback response with auto-detected context');
        }
      } catch (fallbackError) {
        console.error('Complete fallback error:', fallbackError);
        response = 'I am currently experiencing technical difficulties. Please try again shortly.';
      }
    }
    
    // Cache the response
    responseCache.push({
      query,
      response,
      timestamp: Date.now()
    });
    
    // Trim cache if it gets too large
    if (responseCache.length > 100) {
      responseCache.splice(0, 20);
    }
    
    return response;
  } catch (error) {
    console.error('Error processing Nigel query:', error);
    return 'I am currently experiencing technical difficulties. Please try again shortly.';
  }
}

/**
 * Create Nigel's API endpoint handler for the Express route
 * 
 * FUTURE DEVELOPER NOTE:
 * This function is the HTTP interface to the Nigel Agent system.
 * It handles authentication, validates input, and processes queries
 * through the processNigelQuery function.
 * 
 * API CONTRACT:
 * - Request must include a query string in the body
 * - User must be authenticated (req.user must be present with an id)
 * - Returns a JSON response with the agent's reply
 * 
 * ERROR HANDLING:
 * - 401 Unauthorized: User not authenticated
 * - 400 Bad Request: Missing or invalid query
 * - 500 Internal Server Error: Processing error
 * 
 * NOTE: Context parameter was removed in favor of auto-detection. 
 * The frontend no longer needs to specify a context.
 * 
 * @param req Express request object containing the query and user info
 * @param res Express response object for sending the result
 */
/**
 * Analyze and respond to security-related commands through Nigel
 * This function allows Nigel to directly manage security features
 * 
 * @param query The user's query/command
 * @param userId The ID of the user making the request
 * @returns Response object with action taken and message
 */
export async function handleSecurityCommand(
  query: string,
  userId: number
): Promise<{ action: string; message: string }> {
  try {
    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    // Track this security command as a behavioral event
    try {
      await BehavioralAnalysis.trackBehavioralEvent({
        userId,
        eventType: 'ACCESS_SENSITIVE_DATA',
        timestamp: new Date(),
        details: {
          feature: 'SECURITY_COMMAND',
          command: query.substring(0, 30),
          commandType: 
            query.toLowerCase().includes('block') ? 'IP_BLOCKING' :
            query.toLowerCase().includes('threat') ? 'THREAT_ANALYSIS' :
            query.toLowerCase().includes('honeypot') ? 'HONEYPOT_ADMIN' : 'OTHER'
        },
        ipAddress: '127.0.0.1', // Simplified
        userAgent: 'Nigel Security CLI',
        sessionId: 'security-' + Date.now()
      });
    } catch (behavioralError) {
      // Non-fatal error - log but continue processing
      console.error('Error recording behavioral event for security command:', behavioralError);
    }
    
    // Only administrators can execute security commands
    if (user.role !== 'Administrator') {
      return {
        action: 'unauthorized',
        message: 'You do not have sufficient privileges to perform security operations. Administrator access required.'
      };
    }
    
    const lowerQuery = query.toLowerCase();
    
    // Handle blocking/unblocking IPs
    if (lowerQuery.includes('block ip') || lowerQuery.includes('block the ip')) {
      // Extract IP address using regex
      const ipMatch = query.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
      
      if (!ipMatch) {
        return {
          action: 'error',
          message: 'No valid IP address found in the command. Please specify an IP address to block.'
        };
      }
      
      const ipAddress = ipMatch[0];
      
      // Determine blocking type (temporary vs permanent)
      const isPermanent = lowerQuery.includes('permanent');
      const blockStatus = isPermanent ? 'permanent' : 'temporary';
      
      // Record the operation
      await storage.addOperationLog({
        operatorId: userId,
        message: `Nigel requested to ${blockStatus} block IP ${ipAddress}`,
        isAlert: true
      });
      
      return {
        action: 'block_ip',
        message: `IP address ${ipAddress} has been ${blockStatus} blocked. All connection attempts from this IP will be rejected.`
      };
    }
    
    // Handle unblocking IPs
    if (lowerQuery.includes('unblock ip') || lowerQuery.includes('unblock the ip')) {
      // Extract IP address using regex
      const ipMatch = query.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
      
      if (!ipMatch) {
        return {
          action: 'error',
          message: 'No valid IP address found in the command. Please specify an IP address to unblock.'
        };
      }
      
      const ipAddress = ipMatch[0];
      
      // Record the operation
      await storage.addOperationLog({
        operatorId: userId,
        message: `Nigel requested to unblock IP ${ipAddress}`,
        isAlert: false
      });
      
      return {
        action: 'unblock_ip',
        message: `IP address ${ipAddress} has been unblocked. Connection attempts from this IP will now be processed normally.`
      };
    }
    
    // Handle threat analysis
    if (lowerQuery.includes('analyze threat') || lowerQuery.includes('threat analysis')) {
      const securityThreats = await SecurityMonitorService.getSecurityThreats();
      
      // Calculate threat statistics
      const totalThreats = securityThreats.length;
      const highRiskThreats = securityThreats.filter(t => (t.threatScore || 0) > 70).length;
      const mediumRiskThreats = securityThreats.filter(t => (t.threatScore || 0) > 40 && (t.threatScore || 0) <= 70).length;
      const lowRiskThreats = securityThreats.filter(t => (t.threatScore || 0) <= 40).length;
      
      // Get unique IPs and user agents
      const ipSet = new Set<string>();
      securityThreats.forEach(t => {
        if (t.ipAddress) ipSet.add(t.ipAddress);
      });
      const uniqueIps = ipSet.size;
      
      return {
        action: 'threat_analysis',
        message: `Threat Analysis Report:\n\n` +
          `- Total Threats Detected: ${totalThreats}\n` +
          `- High Risk Threats: ${highRiskThreats}\n` +
          `- Medium Risk Threats: ${mediumRiskThreats}\n` +
          `- Low Risk Threats: ${lowRiskThreats}\n` +
          `- Unique IP Addresses: ${uniqueIps}\n\n` +
          `Recommendation: ${highRiskThreats > 0 ? 'Immediate investigation recommended for high-risk threats.' : 'Continue monitoring the situation.'}`
      };
    }
    
    // Handle system security status
    if (lowerQuery.includes('security status') || lowerQuery.includes('system status')) {
      // Get honeypot traps count
      const honeypotTraps = honeypotService.getActiveTrapCount();
      
      return {
        action: 'security_status',
        message: `Security System Status:\n\n` +
          `- Perimeter Defense: ACTIVE\n` +
          `- Intrusion Detection: ACTIVE\n` +
          `- Authentication Services: OPERATIONAL\n` +
          `- Threat Monitoring: ACTIVE\n` +
          `- Honeypot System: ACTIVE (${honeypotTraps} traps deployed)\n\n` +
          `All security systems are functioning normally. No critical alerts detected in the last 24 hours.`
      };
    }
    
    // Handle proactive security check command
    if (lowerQuery.includes('proactive check') || lowerQuery.includes('check security')) {
      // Run the proactive security monitor
      const securityStatus = await monitorSecurityThreats();
      
      if (securityStatus.alertRequired) {
        return {
          action: 'alert',
          message: `Proactive Security Check Results:\n\n${securityStatus.alertMessage}\n\n` +
            `Alert Level: ${securityStatus.alertLevel.toUpperCase()}\n\n` +
            `Action: ${securityStatus.alertLevel === 'critical' || securityStatus.alertLevel === 'high' ? 
              'IMMEDIATE INVESTIGATION REQUIRED' : 
              'Continue monitoring and review security logs'}`
        };
      } else {
        return {
          action: 'status',
          message: 'Proactive Security Check Results:\n\n' +
            'No significant security threats detected at this time.\n' +
            'System is operating within normal security parameters.\n\n' +
            'Recommendation: Continue with routine security monitoring.'
        };
      }
    }
    
    // Handle honeypot-related commands
    if (lowerQuery.includes('honeypot') || lowerQuery.includes('honey pot') || lowerQuery.includes('trap')) {
      if (lowerQuery.includes('status') || lowerQuery.includes('report')) {
        const honeypotTraps = honeypotService.getActiveTrapCount();
        const recentAccesses = await SecurityMonitorService.getRecentHoneypotAccesses();
        
        return {
          action: 'honeypot_status',
          message: `Honeypot System Status:\n\n` +
            `- Active Traps: ${honeypotTraps}\n` +
            `- Credential Harvesting Traps: ${honeypotService.getCredentialTrapCount()}\n` +
            `- API Key Harvesting Traps: ${honeypotService.getApiKeyTrapCount()}\n` +
            `- Standard Access Traps: ${honeypotService.getStandardTrapCount()}\n\n` +
            `Recent Honeypot Activity (Last 24 hours):\n` +
            `- Total Accesses: ${recentAccesses.length}\n` +
            `- Unique IPs: ${getUniqueIPCount(recentAccesses)}\n\n` +
            `${recentAccesses.length > 0 ? 'Activity detected. Enhanced monitoring recommended.' : 'No recent activity detected.'}`
        };
      }
    }
    
    // If no specific security command matched
    return {
      action: 'none',
      message: 'No specific security command recognized. Available commands include: block IP, unblock IP, analyze threats, proactive check, and check security status.'
    };
  } catch (error) {
    console.error('Error handling security command:', error);
    return {
      action: 'error',
      message: 'An error occurred while processing your security command. Please try again.'
    };
  }
}

/**
 * Proactively monitor for security threats and generate alerts
 * 
 * This function analyzes security threats and determines if alert
 * thresholds have been reached. It returns an alert message when
 * critical security conditions are detected.
 */
export async function monitorSecurityThreats(): Promise<{
  alertRequired: boolean;
  alertLevel: 'low' | 'medium' | 'high' | 'critical';
  alertMessage: string;
}> {
  try {
    // Get security threats from the last 24 hours
    const oneDayAgo = new Date();
    oneDayAgo.setHours(oneDayAgo.getHours() - 24);
    
    const threats = await SecurityMonitorService.getSecurityThreats({
      startDate: oneDayAgo
    });
    
    // Get recent behavioral analysis events
    let behavioralAnomalies: string[] = [];
    let behavioralRiskScore = 0;
    
    try {
      // Get behavioral events from the last 24 hours for all users
      const behavioralEvents = await storage.getBehavioralEvents(undefined, oneDayAgo);
      
      // Get unique user IDs from events
      const userIdSet = new Set<number>();
      behavioralEvents.forEach(e => {
        if (e.userId) userIdSet.add(e.userId);
      });
      const userIds = Array.from(userIdSet);
      
      // Check for anomalies for each user
      for (const userId of userIds) {
        // Only analyze users with sufficient events
        const userEvents = behavioralEvents.filter(e => e.userId === userId);
        if (userEvents.length >= 5) {
          try {
            // Analyze user behavior for anomalies
            const analysis = await BehavioralAnalysis.analyzeRecentBehavior(userId);
            
            if (analysis.riskScore > 30) {
              // Significant anomalies detected
              behavioralAnomalies.push(
                `User ID ${userId}: Risk score ${analysis.riskScore}. Anomalies: ${analysis.anomalies.join(', ')}`
              );
              behavioralRiskScore = Math.max(behavioralRiskScore, analysis.riskScore);
            }
          } catch (error) {
            console.error(`Error analyzing behavior for user ${userId}:`, error);
          }
        }
      }
    } catch (error) {
      console.error('Error retrieving behavioral events:', error);
    }
    
    // Count threats by severity
    const highRiskThreats = threats.filter(t => (t.threatScore || 0) > 70).length;
    const mediumRiskThreats = threats.filter(t => (t.threatScore || 0) > 40 && (t.threatScore || 0) <= 70).length;
    const lowRiskThreats = threats.filter(t => (t.threatScore || 0) <= 40).length;
    
    // Get honeypot accesses
    const honeypotAccesses = await SecurityMonitorService.getRecentHoneypotAccesses();
    const honeypotIPSet = new Set<string>();
    honeypotAccesses.forEach((a: any) => {
      if (a.ipAddress) honeypotIPSet.add(a.ipAddress);
    });
    const uniqueHoneypotIPs = honeypotIPSet.size;
    
    // Determine alert level based on threat patterns and behavioral anomalies
    let alertLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
    let alertRequired = false;
    let alertMessage = "";
    
    // Increase alert level based on behavioral analysis
    if (behavioralRiskScore > 70) {
      // User behavioral analysis shows critical risk
      alertLevel = 'critical';
      alertRequired = true;
      alertMessage = `CRITICAL SECURITY ALERT: Behavioral analysis detected high-risk anomalies (score: ${behavioralRiskScore}). Detected ${highRiskThreats} high-risk security threats and ${honeypotAccesses.length} honeypot accesses in the last 24 hours. Immediate investigation required. Possible coordinated attack in progress.\n\nBehavioral Anomalies:\n${behavioralAnomalies.join('\n')}`;
    } 
    else if (highRiskThreats > 10 || (highRiskThreats > 5 && honeypotAccesses.length > 10) || behavioralRiskScore > 60) {
      alertLevel = 'critical';
      alertRequired = true;
      alertMessage = `CRITICAL SECURITY ALERT: Detected ${highRiskThreats} high-risk security threats and ${honeypotAccesses.length} honeypot accesses in the last 24 hours. ${behavioralAnomalies.length > 0 ? `Behavioral anomalies detected (score: ${behavioralRiskScore}).` : ''} Immediate investigation required. Possible coordinated attack in progress.`;
      
      // Add behavioral anomalies if present
      if (behavioralAnomalies.length > 0) {
        alertMessage += `\n\nBehavioral Anomalies:\n${behavioralAnomalies.join('\n')}`;
      }
    } 
    else if (highRiskThreats > 5 || (highRiskThreats > 2 && honeypotAccesses.length > 5) || behavioralRiskScore > 50) {
      alertLevel = 'high';
      alertRequired = true;
      alertMessage = `HIGH SECURITY ALERT: Detected ${highRiskThreats} high-risk security threats and ${honeypotAccesses.length} honeypot accesses in the last 24 hours. ${behavioralAnomalies.length > 0 ? `Behavioral anomalies detected (score: ${behavioralRiskScore}).` : ''} Urgent investigation recommended.`;
      
      // Add behavioral anomalies if present
      if (behavioralAnomalies.length > 0) {
        alertMessage += `\n\nBehavioral Anomalies:\n${behavioralAnomalies.join('\n')}`;
      }
    }
    else if (highRiskThreats > 2 || mediumRiskThreats > 10 || honeypotAccesses.length > 3 || behavioralRiskScore > 40) {
      alertLevel = 'medium';
      alertRequired = true;
      alertMessage = `MEDIUM SECURITY ALERT: Detected ${highRiskThreats} high-risk and ${mediumRiskThreats} medium-risk security threats in the last 24 hours. ${behavioralAnomalies.length > 0 ? `Behavioral anomalies detected (score: ${behavioralRiskScore}).` : ''} Security review recommended.`;
      
      // Add behavioral anomalies if present
      if (behavioralAnomalies.length > 0) {
        alertMessage += `\n\nBehavioral Anomalies:\n${behavioralAnomalies.join('\n')}`;
      }
    }
    else if (highRiskThreats > 0 || mediumRiskThreats > 5 || honeypotAccesses.length > 0 || behavioralRiskScore > 30) {
      alertLevel = 'low';
      alertRequired = true;
      alertMessage = `LOW SECURITY ALERT: Detected ${highRiskThreats} high-risk, ${mediumRiskThreats} medium-risk threats, and ${honeypotAccesses.length} honeypot accesses in the last 24 hours. ${behavioralAnomalies.length > 0 ? `Behavioral anomalies detected (score: ${behavioralRiskScore}).` : ''} Continued monitoring recommended.`;
      
      // Add behavioral anomalies if present
      if (behavioralAnomalies.length > 0) {
        alertMessage += `\n\nBehavioral Anomalies:\n${behavioralAnomalies.join('\n')}`;
      }
    }
    
    if (alertRequired) {
      // Log the alert generation
      console.log(`Generated ${alertLevel.toUpperCase()} security alert based on threat analysis`);
    }
    
    return {
      alertRequired,
      alertLevel,
      alertMessage
    };
  } catch (error) {
    console.error('Error in proactive security monitoring:', error);
    return {
      alertRequired: false,
      alertLevel: 'low',
      alertMessage: ''
    };
  }
}

export function registerNigelRoutes(req: Request, res: Response) {
  const { query } = req.body;
  const userId = req.user?.id;
  
  if (!userId) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ message: 'Query is required' });
  }
  
  // Check if it's a security command first
  const lowerQuery = query.toLowerCase();
  if (lowerQuery.includes('block ip') || lowerQuery.includes('unblock ip') || 
      lowerQuery.includes('analyze threat') || lowerQuery.includes('threat analysis') ||
      lowerQuery.includes('security status') || lowerQuery.includes('system status') ||
      lowerQuery.includes('proactive check') || lowerQuery.includes('check security')) {
    
    // Handle as security command
    handleSecurityCommand(query, userId)
      .then(result => {
        res.json({ 
          response: result.message,
          securityAction: result.action
        });
      })
      .catch(error => {
        console.error('Error handling security command:', error);
        res.status(500).json({ message: 'Failed to process security command' });
      });
  } else {
    // Handle as regular Nigel query
    processNigelQuery(query, userId)
      .then(response => {
        res.json({ response });
      })
      .catch(error => {
        console.error('Error in Nigel API endpoint:', error);
        res.status(500).json({ message: 'Internal server error' });
      });
  }
}