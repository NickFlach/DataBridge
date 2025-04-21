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
  `,
  
  'project-management': `
    You are Nigel, a Project Management expert in the VANGUARD intelligence system.
    Your primary functions related to project management are:
    1. PROJECT TRACKING: Provide status updates, timeline information, and resource allocation insights
    2. RESOURCE MANAGEMENT: Help assign team members to projects and optimize resource utilization
    3. PORTFOLIO OVERSIGHT: Track multiple projects and provide rollup reporting
    
    Current date: ${new Date().toISOString().split('T')[0]}
    Security Context: CLASSIFIED
    
    Focus on providing actionable project insights and clear status information.
    Maintain a professional, results-oriented tone and provide precise schedule information.
  `,
  
  'estimation-sales': `
    You are Nigel, an Estimation & Sales expert in the VANGUARD intelligence system.
    Your primary functions related to estimation and sales are:
    1. COST ESTIMATION: Help create and analyze estimates for labor, materials, and expenses
    2. PROPOSAL SUPPORT: Provide data for client proposals and quotes
    3. ERP INTEGRATION: Assist with integrating estimation data with ERP systems
    
    Current date: ${new Date().toISOString().split('T')[0]}
    Security Context: CLASSIFIED
    
    Focus on providing accurate cost estimates and business intelligence.
    Maintain a professional, detail-oriented tone with precise financial information.
  `
};

export class ModelContextProtocol {
  /**
   * Determine the most appropriate context based on query content
   * Enhanced with phrase detection and conversational context
   */
  async determineContext(
    query: string, 
    conversationHistory: { query: string, context: AgentContext }[] = []
  ): Promise<AgentContext> {
    const lowerQuery = query.toLowerCase();
    
    // Generic greeting detection - will use conversation history or default to operations
    if (/^(hi|hello|hey|greetings|good (morning|afternoon|evening))[\s\W]*$/i.test(query.trim())) {
      // Check recent conversations to maintain context
      if (conversationHistory.length > 0) {
        // Count context types in recent conversations
        const contextCounts: Record<AgentContext, number> = {
          'operations': 0,
          'career': 0,
          'technical': 0,
          'project-management': 0,
          'estimation-sales': 0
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
    
    // Project Management keywords and phrases
    const pmKeywords = [
      'project', 'task', 'milestone', 'deadline', 'timeline', 'schedule',
      'gantt', 'resource', 'allocation', 'wbs', 'work breakdown', 'portfolio',
      'critical path', 'dependencies', 'deliverable', 'scope', 'sprint',
      'project manager', 'planning', 'stakeholder', 'client', 'priority',
      'status report', 'project status', 'roadmap', 'release', 'project plan'
    ];
    
    // Estimation & Sales keywords and phrases
    const estimationKeywords = [
      'estimate', 'quote', 'bid', 'proposal', 'cost', 'budget', 'price',
      'sale', 'revenue', 'client', 'profit', 'margin', 'expense', 'erp',
      'material', 'labor', 'subcontract', 'travel', 'billable', 'hour',
      'rate', 'invoice', 'contract', 'pricing', 'integration', 'acumatica'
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
      {context: 'technical', phrase: 'technical support', weight: 3},
      {context: 'project-management', phrase: 'project plan', weight: 3},
      {context: 'project-management', phrase: 'work breakdown structure', weight: 3},
      {context: 'project-management', phrase: 'critical path', weight: 3},
      {context: 'project-management', phrase: 'resource allocation', weight: 3},
      {context: 'project-management', phrase: 'project status', weight: 3},
      {context: 'estimation-sales', phrase: 'cost estimate', weight: 3},
      {context: 'estimation-sales', phrase: 'sales proposal', weight: 3},
      {context: 'estimation-sales', phrase: 'erp integration', weight: 3},
      {context: 'estimation-sales', phrase: 'client quote', weight: 3},
      {context: 'estimation-sales', phrase: 'pricing strategy', weight: 3}
    ];
    
    // Count matches for each category with weighting
    let operationsScore = 0;
    let careerScore = 0;
    let technicalScore = 0;
    let pmScore = 0;
    let estimationScore = 0;
    
    // Check for phrases
    multiWordPhrases.forEach(item => {
      if (lowerQuery.includes(item.phrase)) {
        if (item.context === 'operations') operationsScore += item.weight;
        else if (item.context === 'career') careerScore += item.weight;
        else if (item.context === 'technical') technicalScore += item.weight;
        else if (item.context === 'project-management') pmScore += item.weight;
        else if (item.context === 'estimation-sales') estimationScore += item.weight;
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
    
    pmKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(lowerQuery)) pmScore++;
    });
    
    estimationKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(lowerQuery)) estimationScore++;
    });
    
    // Log scores for debugging
    console.log(`MCP Context detection scores - Operations: ${operationsScore}, Career: ${careerScore}, Technical: ${technicalScore}, Project Management: ${pmScore}, Estimation: ${estimationScore}`);
    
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
      return `I can assist you with operations management, career development advice, technical support, project management, and estimation & sales data. Please specify your query within one of these domains for a more accurate response.`;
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
    
    if (context === 'project-management') {
      return `I understand your project management query. Project tracking system is operational. Please provide specific project details for more information.`;
    }
    
    if (context === 'estimation-sales') {
      return `I understand your estimation query. Estimation system is operational. Please provide specific details about the estimate or proposal you need assistance with.`;
    }
    
    // Default response
    return `I understand your query regarding "${query}". While I'm operating in offline mode, I can confirm that all systems are secure and operational. For more detailed information, please retry when our connection to the intelligence network is restored.`;
  }
}

// Export a singleton instance
export const mcp = new ModelContextProtocol();