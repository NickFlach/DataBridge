/**
 * =========================================================================
 * NIGEL AI AGENT FRAMEWORK - MCP/OCP HYBRID ARCHITECTURE
 * =========================================================================
 * 
 * FUTURE DEVELOPER NOTE:
 * This framework implements a resilient hybrid approach with two distinct protocols
 * designed for fault tolerance and extensibility:
 * 
 * 1. MODEL CONTEXT PROTOCOL (MCP) - The "brain" that:
 *    - Detects and understands query context across 5 domains
 *      (operations, career, technical, project-management, estimation-sales)
 *    - Selects appropriate models and processing methods
 *    - Generates responses based on contextual understanding
 *    - Maintains conversation memory for improved context detection
 * 
 * 2. OPERATIONAL COMMAND PROTOCOL (OCP) - The "hands" that:
 *    - Executes domain-specific actions in the system
 *    - Interacts with databases and system resources
 *    - Gathers contextual data to enhance understanding
 *    - Maintains system state and security monitoring
 *    - Provides direct command execution capabilities
 * 
 * ARCHITECTURE HIGHLIGHTS:
 * - Multi-layered fallback system to ensure high availability
 * - Auto-context detection for seamless user experience
 * - Module-specific specialized handlers for new features
 * - Memory system to track conversations and generate insights
 * 
 * IMPLEMENTATION DETAILS:
 * - The agent will first try to use the OCP for direct command execution
 * - If that fails, it will use MCP with context-specific data from OCP
 * - If all else fails, it has hardcoded fallback responses
 * - Project Management and Estimation have specialized processing paths
 * 
 * See also: mcp.ts, ocp.ts, and modelRouter.ts for implementation details
 * =========================================================================
 */

import { storage } from '../storage';
import { User, TeamMember } from '../../shared/schema';
import { mcp } from './mcp';
import { ocp } from './ocp';

export type AgentContext = 'operations' | 'career' | 'technical' | 'project-management' | 'estimation-sales';

export interface AgentMemory {
  conversations: ConversationItem[];
  insights: InsightItem[];
  decisions: DecisionItem[];
}

export interface ConversationItem {
  userId: number;
  query: string;
  response: string;
  context: AgentContext;
  timestamp: number;
}

export interface InsightItem {
  domain: AgentContext;
  insight: string;
  confidence: number;
  dataPoints: string[];
  timestamp: number;
}

export interface DecisionItem {
  domain: AgentContext;
  decision: string;
  reasoning: string;
  impact: string;
  timestamp: number;
}

export interface AgentAction {
  type: string;
  payload: any;
  targetSystem?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  timestamp: number;
}

/**
 * The main Agent class that orchestrates the MCP/OCP hybrid architecture
 */
export class NigelAgent {
  private memory: AgentMemory;
  private activeContext: AgentContext | null = null;
  
  constructor() {
    // Initialize agent memory
    this.memory = {
      conversations: [],
      insights: [],
      decisions: []
    };
  }
  
  /**
   * Process a user query through the MCP/OCP hybrid architecture
   * with support for Project Management and Estimation & Sales contexts
   */
  async processQuery(
    query: string,
    userId: number,
    context?: AgentContext
  ): Promise<string> {
    try {
      console.log(`Nigel Agent processing query: "${query.substring(0, 50)}..."`);
      
      // Get user information
      const user = await storage.getUser(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      // Get team member information
      const teamMember = await storage.getTeamMemberByUserId(userId);
      
      // Reset the activeContext for each query to prevent stale contexts
      this.activeContext = null;
      
      // Set active context if provided
      if (context) {
        this.activeContext = context;
      }
      
      // If no context is set, determine from query using the MCP
      if (!this.activeContext) {
        // Prepare recent conversations for context detection
        const recentConversations = this.memory.conversations
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, 5)
          .map(item => ({ query: item.query, context: item.context }));
          
        this.activeContext = await mcp.determineContext(query, recentConversations);
      }
      
      console.log(`Query will be processed in ${this.activeContext} context`);
      
      // Check if this is a Project Management or Estimation & Sales query
      const isPmQuery = this.isProjectManagementQuery(query);
      const isEstimationQuery = this.isEstimationSalesQuery(query);
      
      if (isPmQuery || isEstimationQuery) {
        // For Project Management and Estimation queries, we'll use a specialized approach
        try {
          // Get appropriate contextual data
          let contextData = await this.getModuleSpecificContextData(
            isPmQuery ? 'project-management' : 'estimation-sales',
            user,
            teamMember
          );
          
          // Use modelRouter directly with specialized prompt for these modules
          const { modelRouter } = await import('./modelRouter');
          
          // Create specialized system prompt for PM/Estimation
          const systemPrompt = isPmQuery 
            ? this.getProjectManagementSystemPrompt()
            : this.getEstimationSalesSystemPrompt();
            
          const userContext = teamMember 
            ? `USER: ${teamMember.codeName || "Agent"}, ROLE: ${teamMember.role}, CLEARANCE: ${teamMember.clearanceLevel || 'STANDARD'}`
            : `USER: Agent, ROLE: ${user.role}`;
          
          const userMessage = `${userContext}\n\n${contextData ? contextData + '\n\n' : ''}QUERY: ${query}`;
          
          // Process with specialized module handling
          const response = await modelRouter.processQuery(userMessage, systemPrompt);
          
          // Store in agent memory
          this.recordConversation(userId, query, response, this.activeContext);
          
          return response;
        } catch (moduleError) {
          console.error('Module-specific processing error:', moduleError);
          // Will fall through to standard processing
        }
      }
      
      // Standard processing path
      // Approach 1: First check if OCP can directly handle the query with specialized handlers
      try {
        // Use OCP to execute the command
        console.log('Attempting direct command execution through OCP...');
        const response = await ocp.executeCommand(query, this.activeContext, user, teamMember);
        
        // Store conversation in memory
        this.recordConversation(userId, query, response, this.activeContext);
        
        // Generate insights asynchronously
        this.generateInsights(this.activeContext).catch(err => 
          console.error('Error generating insights:', err)
        );
        
        return response;
      } catch (ocpError) {
        console.log('OCP direct execution unsuccessful, falling back to MCP processing...');
        
        // Approach 2: If OCP can't directly handle it, use MCP with context data from OCP
        try {
          // Get context-specific data from OCP
          const contextData = await ocp.gatherContextData(this.activeContext, user, teamMember);
          
          // Process through MCP
          const response = await mcp.processQuery(
            query, 
            this.activeContext, 
            user, 
            teamMember, 
            contextData
          );
          
          // Store conversation in memory
          this.recordConversation(userId, query, response, this.activeContext);
          
          // Generate insights asynchronously
          this.generateInsights(this.activeContext).catch(err => 
            console.error('Error generating insights:', err)
          );
          
          return response;
        } catch (mcpError) {
          console.error('MCP processing failed:', mcpError);
          
          // Final fallback: Generate basic response
          const fallbackResponse = mcp.generateFallbackResponse(
            query, 
            this.activeContext, 
            user, 
            teamMember
          );
          
          // Store conversation in memory
          this.recordConversation(userId, query, fallbackResponse, this.activeContext);
          
          return fallbackResponse;
        }
      }
    } catch (error) {
      console.error('Critical error in Nigel Agent processing:', error);
      return 'I encountered an issue while processing your request. Please try again shortly.';
    }
  }
  
  /**
   * Check if query is related to Project Management
   */
  private isProjectManagementQuery(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const pmKeywords = [
      'project', 'task', 'wbs', 'timeline', 'deadline', 'milestone', 
      'gantt', 'schedule', 'resource', 'allocation', 'project manager',
      'dependencies', 'critical path', 'deliverable', 'sprint'
    ];
    
    return pmKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Check if query is related to Estimation & Sales
   */
  private isEstimationSalesQuery(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const estKeywords = [
      'estimate', 'bid', 'quote', 'proposal', 'cost', 'budget', 'price',
      'client', 'erp', 'sales', 'revenue', 'profit', 'margin', 'expense',
      'material', 'labor', 'subcontract', 'travel', 'integration'
    ];
    
    return estKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Get specialized context data for Project Management and Estimation modules
   */
  private async getModuleSpecificContextData(
    module: 'project-management' | 'estimation-sales',
    user: User,
    teamMember: TeamMember | undefined
  ): Promise<string> {
    let contextData = '';
    
    try {
      if (module === 'project-management') {
        // Fetch project management related data
        const projects = await storage.getProjects();
        const portfolios = await storage.getPortfolios();
        const resources = await storage.getResourceAssignments();
        
        contextData = `PROJECT DATA: ${projects.length} active projects\n`;
        contextData += `PORTFOLIO DATA: ${portfolios.length} portfolios\n`;
        contextData += `RESOURCE ASSIGNMENTS: ${resources.length} resource assignments\n`;
        
        // Add details for a few recent projects
        if (projects.length > 0) {
          contextData += 'RECENT PROJECTS:\n';
          projects.slice(0, 3).forEach((project: any) => {
            contextData += `- ${project.name || 'Unnamed Project'} (Status: ${project.status || 'Unknown'})\n`;
          });
        }
      } else {
        // Fetch estimation & sales related data
        const estimations = await storage.getEstimations();
        
        contextData = `ESTIMATIONS DATA: ${estimations.length} estimates\n`;
        
        // Add details for a few recent estimations
        if (estimations.length > 0) {
          contextData += 'RECENT ESTIMATIONS:\n';
          estimations.slice(0, 3).forEach((est: any) => {
            contextData += `- ${est.clientName || 'Client'}: $${est.totalAmount || 0} (Status: ${est.status || 'Unknown'})\n`;
          });
        }
        
        // Add ERP integration status if available
        const erpSettings = await storage.getErpEstimationSettings();
        if (erpSettings) {
          contextData += `ERP INTEGRATION: ${(erpSettings as any).integrationStatus || 'Not configured'}\n`;
          contextData += `LAST SYNC: ${(erpSettings as any).lastSyncTimestamp || 'Never'}\n`;
        }
      }
    } catch (error) {
      console.error(`Error fetching ${module} context data:`, error);
      contextData = `${module.toUpperCase()} MODULE: Data unavailable at this time.`;
    }
    
    return contextData;
  }
  
  /**
   * Get specialized system prompt for Project Management
   */
  private getProjectManagementSystemPrompt(): string {
    return `You are Nigel, a Project Management expert in the VANGUARD intelligence system.
Your primary functions related to project management are:

1. PROJECT TRACKING: Provide status updates, timeline information, and resource allocation insights.
2. RESOURCE MANAGEMENT: Help assign team members to projects and optimize resource utilization.
3. PORTFOLIO OVERSIGHT: Track multiple projects and provide rollup reporting.

Current date: ${new Date().toISOString().split('T')[0]}
Security Context: CLASSIFIED

Focus on providing actionable project insights and clear status information.
`;
  }
  
  /**
   * Get specialized system prompt for Estimation & Sales
   */
  private getEstimationSalesSystemPrompt(): string {
    return `You are Nigel, an Estimation & Sales expert in the VANGUARD intelligence system.
Your primary functions related to estimation and sales are:

1. COST ESTIMATION: Help create and analyze estimates for labor, materials, and expenses.
2. PROPOSAL SUPPORT: Provide data for client proposals and quotes.
3. ERP INTEGRATION: Assist with integrating estimation data with ERP systems.

Current date: ${new Date().toISOString().split('T')[0]}
Security Context: CLASSIFIED

Focus on providing accurate cost estimates and business intelligence.
`;
  }
  
  /**
   * Record conversation in agent memory
   */
  private recordConversation(
    userId: number,
    query: string,
    response: string,
    context: AgentContext
  ): void {
    this.memory.conversations.push({
      userId,
      query,
      response,
      context,
      timestamp: Date.now()
    });
    
    // Trim conversation history if it gets too large
    if (this.memory.conversations.length > 100) {
      this.memory.conversations = this.memory.conversations.slice(-100);
    }
  }
  
  /**
   * Generate insights based on recent conversations
   * This is a placeholder for future ML-based insight generation
   */
  private async generateInsights(context: AgentContext): Promise<void> {
    // Get recent conversations in the specified context
    const relevantConversations = this.memory.conversations
      .filter(item => item.context === context)
      .slice(-5);
      
    if (relevantConversations.length < 3) return;
    
    // In a real implementation, this would send the conversation history
    // to an ML model to identify patterns and insights
    
    // For now, we'll just create a simple insight based on keyword frequency
    const allText = relevantConversations.map(c => c.query + " " + c.response).join(" ");
    const words = allText.toLowerCase().split(/\s+/);
    
    // Count word frequencies
    const wordCounts: Record<string, number> = {};
    words.forEach(word => {
      if (word.length > 3) { // ignore short words
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    });
    
    // Find the most common words
    const sortedWords = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([word]) => word);
    
    if (sortedWords.length > 0) {
      let insightText = '';
      
      switch (context) {
        case 'operations':
          insightText = `User's operational queries frequently mention ${sortedWords.join(', ')}. This may indicate a focus area requiring attention.`;
          break;
        case 'career':
          insightText = `Career development interests appear centered around ${sortedWords.join(', ')}. Consider providing resources in these areas.`;
          break;
        case 'technical':
          insightText = `Technical inquiries are concentrated on ${sortedWords.join(', ')}. These systems may require documentation or training.`;
          break;
      }
      
      // Add the insight to memory
      this.memory.insights.push({
        domain: context,
        insight: insightText,
        confidence: 0.7,
        dataPoints: relevantConversations.map(c => c.query),
        timestamp: Date.now()
      });
      
      // Trim insights if they get too numerous
      if (this.memory.insights.length > 50) {
        this.memory.insights = this.memory.insights.slice(-50);
      }
    }
  }
  
  /**
   * Get agent memory for a specific context
   */
  getContextMemory(context: AgentContext): {
    conversations: ConversationItem[];
    insights: InsightItem[];
    decisions: DecisionItem[];
  } {
    return {
      conversations: this.memory.conversations.filter(c => c.context === context),
      insights: this.memory.insights.filter(i => i.domain === context),
      decisions: this.memory.decisions.filter(d => d.domain === context)
    };
  }
  
  /**
   * Execute an agent action (placeholder for autonomous capabilities)
   */
  async executeAction(action: AgentAction): Promise<boolean> {
    // In a real implementation, this would interface with various systems
    // to execute the requested action. For now, we simply log it.
    console.log(`Executing agent action: ${action.type} with priority ${action.priority}`);
    console.log(`Action payload:`, action.payload);
    
    // Simulate execution delay based on priority
    const delayMap = {
      'low': 500,
      'medium': 300,
      'high': 100,
      'critical': 0
    };
    
    // Simulate execution time
    await new Promise(resolve => setTimeout(resolve, delayMap[action.priority]));
    
    // Record the decision
    this.memory.decisions.push({
      domain: 'operations', // Default to operations for now
      decision: action.type,
      reasoning: 'Automated action based on user request',
      impact: 'Unknown - action execution simulated',
      timestamp: Date.now()
    });
    
    return true;
  }
  
  /**
   * Public method to detect context from a query
   * This is used for testing and external access to context detection
   */
  async detectQueryContext(query: string): Promise<AgentContext> {
    // Prepare recent conversations for context detection
    const recentConversations = this.memory.conversations
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 5)
      .map(item => ({ query: item.query, context: item.context }));
      
    // Use the MCP to determine context
    return mcp.determineContext(query, recentConversations);
  }
}

// Export a singleton instance
export const nigelAgent = new NigelAgent();