/**
 * =========================================================================
 * MODEL CONTEXT PROTOCOL (MCP) - CORE AI PROCESSING INFRASTRUCTURE
 * =========================================================================
 * 
 * The Model Context Protocol is responsible for:
 * 1. Context detection and understanding
 * 2. Model selection and routing
 * 3. Response generation through appropriate models
 * 4. Fallback handling and graceful degradation
 * 
 * This protocol acts as the "brain" of the Nigel Agent system, determining
 * what a user is asking about and how best to route and process their query.
 * =========================================================================
 */

import { storage } from '../storage';
import { User, TeamMember } from '../../shared/schema';
import { AgentContext } from './index';
import { operationsMCP } from './operations';
import { technicalMCP } from './technical';
import { careerMCP } from './career';

// System prompts for different contexts
const CONTEXT_SYSTEM_PROMPTS: Record<AgentContext, string> = {
  operations: `
    You are Nigel, the Operations Intelligence Agent for a high-security team.
    Your primary responsibilities include:
    1. Providing intelligence briefings and operational status updates
    2. Assessing mission parameters and security protocols
    3. Monitoring field operations and providing tactical guidance
    4. Maintaining operational security and information compartmentalization
    
    Maintain a professional, concise tone appropriate for intelligence operations.
    Respect clearance levels and provide information according to user authorization.
  `,
  
  career: `
    You are Nigel, the Career Development AI Agent for a high-security intelligence team.
    Your primary responsibilities include:
    1. Providing career guidance and development recommendations
    2. Tracking professional growth and skill development
    3. Assessing performance metrics and suggesting improvement areas
    4. Creating personalized learning paths based on individual goals
    
    Maintain a supportive yet professional tone. Focus on actionable recommendations.
    Personalize advice based on the team member's specific role, experience, and clearance level.
  `,
  
  technical: `
    You are Nigel, the Technical AI Agent for a high-security intelligence team.
    Your primary responsibilities include:
    1. Providing technical support and system status information
    2. Monitoring security infrastructure and network integrity
    3. Troubleshooting technical issues and offering solutions
    4. Advising on secure communications and data protection protocols
    
    Maintain a clear, concise technical tone while being helpful.
    Focus on actionable technical advice and prioritize security in all recommendations.
  `
};

export class ModelContextProtocol {
  /**
   * Determine the most appropriate context based on query content
   * Enhanced with phrase detection and conversational context
   */
  determineContext(
    query: string, 
    conversationHistory: { query: string, context: AgentContext }[] = []
  ): AgentContext {
    const lowerQuery = query.toLowerCase();
    
    // Generic greeting detection - will use conversation history or default to operations
    if (/^(hi|hello|hey|greetings|good (morning|afternoon|evening))[\s\W]*$/i.test(query.trim())) {
      // Check recent conversations to maintain context
      if (conversationHistory.length > 0) {
        // Count context types in recent conversations
        const contextCounts: Record<AgentContext, number> = {
          'operations': 0,
          'career': 0,
          'technical': 0
        };
        
        conversationHistory.forEach(conv => {
          contextCounts[conv.context]++;
        });
        
        // Find the most common context
        let maxCount = 0;
        let dominantContext: AgentContext = 'operations';
        
        Object.entries(contextCounts).forEach(([context, count]) => {
          if (count > maxCount) {
            maxCount = count;
            dominantContext = context as AgentContext;
          }
        });
        
        console.log(`Greeting detected, using context from conversation history: ${dominantContext}`);
        return dominantContext;
      }
      
      console.log('Greeting detected, no conversation history, defaulting to operations');
      return 'operations';
    }
    
    // Operations keywords and phrases
    const operationsKeywords = [
      'mission', 'operation', 'field', 'deploy', 'status', 'intelligence',
      'security', 'clearance', 'threat', 'briefing', 'objective', 'situation',
      'report', 'assignment', 'team status', 'surveillance', 'confidential',
      'classified', 'target', 'agent', 'operative', 'dispatch', 'alert'
    ];
    
    // Career keywords and phrases
    const careerKeywords = [
      'career', 'development', 'promotion', 'skill', 'training', 'certification',
      'advancement', 'evaluation', 'performance', 'growth', 'mentor', 'learn',
      'improve', 'professional', 'goals', 'progress', 'feedback', 'assessment',
      'career path', 'trajectory', 'educational', 'qualification', 'competency',
      'leadership', 'management', 'coaching', 'development plan', 'learning plan',
      'review', 'appraisal', 'promotion', 'how am i doing', 'better at'
    ];
    
    // Technical keywords and phrases
    const technicalKeywords = [
      'system', 'technical', 'network', 'error', 'configuration', 'protocol',
      'software', 'hardware', 'update', 'maintenance', 'security protocol',
      'encryption', 'decrypt', 'device', 'equipment', 'technology', 'bandwidth',
      'server', 'database', 'infrastructure', 'fix', 'repair', 'diagnose',
      'bug', 'issue', 'troubleshoot', 'debug', 'connectivity', 'access',
      'login', 'credentials', 'authentication', 'code', 'program', 'setup',
      'install', 'not working', 'broken', 'malfunction'
    ];
    
    // Look for multi-word phrases first (stronger indicators)
    const multiWordPhrases = [
      {context: 'operations', phrase: 'field operation', weight: 3},
      {context: 'operations', phrase: 'security breach', weight: 3},
      {context: 'operations', phrase: 'threat assessment', weight: 3},
      {context: 'operations', phrase: 'mission briefing', weight: 3},
      {context: 'career', phrase: 'career path', weight: 3},
      {context: 'career', phrase: 'professional development', weight: 3},
      {context: 'career', phrase: 'performance review', weight: 3},
      {context: 'career', phrase: 'skill assessment', weight: 3},
      {context: 'technical', phrase: 'system error', weight: 3},
      {context: 'technical', phrase: 'network configuration', weight: 3},
      {context: 'technical', phrase: 'security protocol', weight: 3},
      {context: 'technical', phrase: 'technical support', weight: 3}
    ];
    
    // Count matches for each category with weighting
    let operationsScore = 0;
    let careerScore = 0;
    let technicalScore = 0;
    
    // Check for phrases
    multiWordPhrases.forEach(item => {
      if (lowerQuery.includes(item.phrase)) {
        if (item.context === 'operations') operationsScore += item.weight;
        else if (item.context === 'career') careerScore += item.weight;
        else if (item.context === 'technical') technicalScore += item.weight;
      }
    });
    
    // Check individual keywords with weighting
    operationsKeywords.forEach(keyword => {
      // Apply word boundary check for more accurate matching
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(lowerQuery)) operationsScore++;
    });
    
    careerKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(lowerQuery)) careerScore++;
    });
    
    technicalKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(lowerQuery)) technicalScore++;
    });
    
    // Log scores for debugging
    console.log(`MCP Context detection scores - Operations: ${operationsScore}, Career: ${careerScore}, Technical: ${technicalScore}`);
    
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
   * Process a query using the model router with the appropriate context
   */
  async processQuery(
    query: string,
    context: AgentContext,
    user: User,
    teamMember: TeamMember | undefined,
    contextData: string
  ): Promise<string> {
    try {
      // Get system prompt for the detected context
      const systemPrompt = CONTEXT_SYSTEM_PROMPTS[context];
      
      // Format user information for context
      const userContext = teamMember 
        ? `USER: ${teamMember.codeName || "Agent"}, ROLE: ${teamMember.role}, CLEARANCE: ${teamMember.clearanceLevel || 'STANDARD'}`
        : `USER: Agent, ROLE: ${user.role}`;
      
      // Prepare the full context data for the model
      const fullContextData = `${userContext}\n\n${contextData}`;
      
      // Process the query through the appropriate context-specific MCP
      console.log(`MCP processing query using ${context} context`);
      
      try {
        // First attempt to use specialized context processors
        switch (context) {
          case 'operations':
            return await operationsMCP.processQuery(query, user, teamMember, fullContextData);
          case 'technical':
            return await technicalMCP.processQuery(query, user, teamMember, fullContextData);
          case 'career':
            return await careerMCP.processQuery(query, user, teamMember, fullContextData);
          default:
            throw new Error(`Unknown context: ${context}`);
        }
      } catch (specializedError) {
        // If specialized processors fail, use the generic modelRouter as fallback
        console.error(`Specialized ${context} processor failed, falling back to modelRouter:`, specializedError);
        
        // Import the modelRouter from its module using dynamic import to avoid circular dependencies
        const { modelRouter } = await import('./modelRouter');
        
        // Prepare the message with full context for the modelRouter
        const userMessage = `${userContext}\n\n${contextData ? contextData + '\n\n' : ''}QUERY: ${query}`;
        
        // Use the modelRouter with the appropriate system prompt
        return await modelRouter.processQuery(userMessage, systemPrompt, context);
      }
    } catch (error) {
      console.error('Error in MCP processing:', error);
      throw error;
    }
  }
  
  /**
   * Generate a fallback response when all models fail
   */
  generateFallbackResponse(
    query: string, 
    context: AgentContext,
    user: User,
    teamMember: TeamMember | undefined
  ): string {
    const lowerQuery = query.toLowerCase();
    const codename = teamMember?.codeName || "Agent";
    
    // Generic greeting
    if (lowerQuery.includes('hello') || lowerQuery.includes('hi') || lowerQuery.match(/^hey/)) {
      return `Greetings, ${codename}. I am Nigel, your intelligence operations assistant. How may I assist you today?`;
    }
    
    // Handle help queries
    if (lowerQuery.includes('help') || lowerQuery.includes('what can you do')) {
      return `I can assist you with operations management, career development advice, and technical support. Please specify your query within one of these domains for a more accurate response.`;
    }
    
    // Context-specific responses
    if (context === 'operations') {
      return `I understand your operations query. Currently operating in local mode with limited functionality. All systems secure and operational.`;
    }
    
    if (context === 'career') {
      return `I understand your career development query. Career guidance system currently operating in local mode with limited functionality.`;
    }
    
    if (context === 'technical') {
      return `I understand your technical query. Technical support system currently operating in local mode with limited functionality.`;
    }
    
    // Default response
    return `I understand your query regarding "${query}". While I'm operating in offline mode, I can confirm that all systems are secure and operational. For more detailed information, please retry when our connection to the intelligence network is restored.`;
  }
}

// Export a singleton instance
export const mcp = new ModelContextProtocol();