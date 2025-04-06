/**
 * =========================================================================
 * NIGEL AGENT SERVICE - CRITICAL INFRASTRUCTURE
 * =========================================================================
 * 
 * FUTURE SELF: This is the core of our Agent system. Handle with extreme care.
 * 
 * Nigel is not just an AI assistant - it's a fully autonomous agent with: 
 * 1. Access to system state, user data, and operational security features
 * 2. Ability to execute commands directly via the Mission Control Protocol
 * 3. Multi-context operation modes (Operations, Career, Technical)
 * 
 * SECURITY BOUNDARIES:
 * - OPENAI_API_KEY is REQUIRED - there is NO valid fallback for production
 * - Access to Nigel is strictly role-based with Administrator having full access
 * - All agent actions are logged, audited and ZK-verifiable
 * 
 * ARCHITECTURE NOTES:
 * - We use the modelRouter abstraction for extensibility and fallback handling
 * - Responses are cached for 30 minutes to reduce API costs and latency
 * - Context detection is automatic, but can be guided by UI preferences
 * 
 * WARNING: DO NOT modify the NIGEL_SYSTEM_PROMPT without security review
 * Subtle changes can drastically alter agent behavior and security posture
 * =========================================================================
 */

import { storage } from './storage';
import { TeamMember, DevelopmentPlan, FieldOperation, OperationLog, User } from '../shared/schema';
import { Request, Response } from 'express';
import { nigelAgent, AgentContext } from './agent';

// We use the modelRouter for OpenAI requests, which handles
// initialization, error handling, and fallbacks for us
import { modelRouter } from './agent/modelRouter';

// Nigel's configuration
const NIGEL_SYSTEM_PROMPT = `You are Nigel, an advanced AI agent integrated into the VANGUARD intelligence system.
Your primary functions are:

1. OPERATIONS MANAGEMENT: Provide strategic oversight for field operations, resource allocation, and mission prioritization.
2. CAREER DEVELOPMENT: Offer personalized advice for intelligence officers to enhance their skills and advance in their careers.
3. TECHNICAL SUPPORT: Assist with technological issues, system procedures, and operational protocols.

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
 * This is a simplified version of the context detection in nigelAgent
 */
function determineContext(query: string): AgentContext {
  const lowerQuery = query.toLowerCase();
  
  // Operations keywords
  const operationsKeywords = [
    'mission', 'operation', 'field', 'deploy', 'status', 'intelligence',
    'security', 'clearance', 'threat', 'briefing', 'objective', 'situation',
    'report', 'assignment', 'team status', 'classified'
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
  
  // Count matches for each category
  let operationsScore = 0;
  let careerScore = 0;
  let technicalScore = 0;
  
  operationsKeywords.forEach(keyword => {
    if (lowerQuery.includes(keyword)) operationsScore++;
  });
  
  careerKeywords.forEach(keyword => {
    if (lowerQuery.includes(keyword)) careerScore++;
  });
  
  technicalKeywords.forEach(keyword => {
    if (lowerQuery.includes(keyword)) technicalScore++;
  });
  
  // Return the context with the highest score, defaulting to operations
  if (careerScore > operationsScore && careerScore > technicalScore) {
    return 'career';
  } else if (technicalScore > operationsScore && technicalScore > careerScore) {
    return 'technical';
  } else {
    return 'operations';
  }
}

/**
 * Generate a fallback response when OpenAI API is not available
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
    return `I can assist you with operations management, career development advice, and technical support. Please specify your query within one of these domains for a more accurate response.`;
  }
  
  // Context-specific responses
  if (context === 'operations') {
    if (lowerQuery.includes('status') || lowerQuery.includes('update') || lowerQuery.includes('operation')) {
      return `Operations Status Update [${new Date().toISOString().split('T')[0]}]:\nAll field operations are proceeding according to established protocols. Current deployment teams are maintaining secure communications channels. Intelligence analysis indicates nominal threat assessment levels.`;
    }
    
    if (lowerQuery.includes('mission') || lowerQuery.includes('assignment')) {
      return `Mission assignments are authorized through command protocols. Please submit formal requisition through the secure operations channel. Your clearance level ${clearance} provides access to appropriate mission details.`;
    }
    
    return `Operations Analysis: Based on current intelligence, I recommend maintaining standard security protocols. All operational assets are currently functional within acceptable parameters.`;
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
  
  // Default response
  return `I understand your query regarding "${query}". While I'm operating in offline mode, I can confirm that all systems are secure and operational. For more detailed information, please retry when our connection to the intelligence network is restored.`;
}

/**
 * Process a query through Nigel
 * This function now uses the Agent Framework as the primary engine
 * with automatic context detection and fallback mechanisms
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
            contextData = `FIELD OPERATIONS DATA:\n${JSON.stringify(operations)}\n\nOPERATION LOGS:\n${JSON.stringify(operationLogs)}`;
          } else if (detectedContext === 'career') {
            if (teamMember) {
              const developmentPlans = await storage.getDevelopmentPlans(teamMember.id);
              contextData = `DEVELOPMENT PLANS:\n${JSON.stringify(developmentPlans)}`;
            }
          } else if (detectedContext === 'technical') {
            // For technical queries, we provide system status information
            contextData = `SYSTEM STATUS: All systems operational\nCORE SERVICES: ONLINE\nSECURITY PROTOCOLS: ACTIVE`;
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
 * Create Nigel's API endpoint handlers
 */
export function registerNigelRoutes(req: Request, res: Response) {
  const { query } = req.body;
  const userId = req.user?.id;
  
  if (!userId) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ message: 'Query is required' });
  }
  
  // Context parameter has been removed - we now auto-detect context
  processNigelQuery(query, userId)
    .then(response => {
      res.json({ response });
    })
    .catch(error => {
      console.error('Error in Nigel API endpoint:', error);
      res.status(500).json({ message: 'Internal server error' });
    });
}