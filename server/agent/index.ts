/**
 * Nigel AI Agent Framework
 * Core system for autonomous agent capabilities
 */

import { storage } from '../storage';
import { User, TeamMember } from '../../shared/schema';

export type AgentContext = 'operations' | 'career' | 'technical';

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

// The main Agent class that orchestrates all MCPs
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
   * Process a user query through the appropriate MCP
   */
  async processQuery(
    query: string,
    userId: number,
    context?: AgentContext
  ): Promise<string> {
    try {
      // Get user information
      const user = await storage.getUser(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      // Get team member information
      const teamMember = await storage.getTeamMemberByUserId(userId);
      
      // Set active context if provided
      if (context) {
        this.activeContext = context;
      }
      
      // If no context is set, determine from query
      if (!this.activeContext) {
        this.activeContext = this.determineContext(query);
      }
      
      // Route to appropriate MCP
      let response = await this.routeToMCP(query, user, teamMember, this.activeContext);
      
      // Store conversation in memory
      this.recordConversation(userId, query, response, this.activeContext);
      
      // Generate insights asynchronously
      this.generateInsights(this.activeContext).catch(err => 
        console.error('Error generating insights:', err)
      );
      
      return response;
      
    } catch (error) {
      console.error('Error in agent processing:', error);
      return 'I encountered an issue while processing your request. Please try again shortly.';
    }
  }
  
  /**
   * Route the query to the appropriate MCP
   * This will be expanded when we implement the actual MCPs
   */
  private async routeToMCP(
    query: string, 
    user: User, 
    teamMember: TeamMember | undefined, 
    context: AgentContext
  ): Promise<string> {
    // For now, we'll use a simple response generation based on context
    // This will be replaced with actual MCP implementations
    switch (context) {
      case 'operations':
        return this.generateOperationsResponse(query, user, teamMember);
      case 'career':
        return this.generateCareerResponse(query, user, teamMember);
      case 'technical':
        return this.generateTechnicalResponse(query, user, teamMember);
      default:
        return "I'm not sure which context to use. Please specify if this is an operations, career, or technical question.";
    }
  }
  
  /**
   * Determine the most appropriate context based on query content
   * Enhanced with phrase detection and conversational context
   */
  private determineContext(query: string): AgentContext {
    const lowerQuery = query.toLowerCase();
    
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
    
    // Context detection with weighted scoring
    // Weight words that are more distinctive of each domain higher
    // Give extra weight to multi-word phrases that strongly indicate domain
    
    // Count matches for each category with weighting
    let operationsScore = 0;
    let careerScore = 0;
    let technicalScore = 0;
    
    // Generic greeting detection - will use conversation history or default to operations
    if (/^(hi|hello|hey|greetings|good (morning|afternoon|evening))[\s\W]*$/i.test(query.trim())) {
      // Check recent conversations to maintain context
      if (this.memory.conversations.length > 0) {
        const recentConversations = this.memory.conversations
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, 5);
          
        // Count context types in recent conversations
        const contextCounts: Record<AgentContext, number> = {
          'operations': 0,
          'career': 0,
          'technical': 0
        };
        
        recentConversations.forEach(conv => {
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
    console.log(`Context detection scores - Operations: ${operationsScore}, Career: ${careerScore}, Technical: ${technicalScore}`);
    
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
   * Placeholder for operations MCP
   */
  private generateOperationsResponse(
    query: string, 
    user: User, 
    teamMember: TeamMember | undefined
  ): string {
    const lowerQuery = query.toLowerCase();
    const username = user.username.charAt(0).toUpperCase() + user.username.slice(1);
    const clearance = teamMember?.clearanceLevel || 'STANDARD';
    
    if (lowerQuery.includes('status') || lowerQuery.includes('update') || lowerQuery.includes('operation')) {
      return `Operations Status Update [${new Date().toISOString().split('T')[0]}]:\nAll field operations are proceeding according to established protocols. Current deployment teams are maintaining secure communications channels. Intelligence analysis indicates nominal threat assessment levels.`;
    }
    
    if (lowerQuery.includes('mission') || lowerQuery.includes('assignment')) {
      return `Mission assignments are authorized through command protocols. Please submit formal requisition through the secure operations channel. Your clearance level ${clearance} provides access to appropriate mission details.`;
    }
    
    return `Operations Analysis: Based on current intelligence, I recommend maintaining standard security protocols. All operational assets are currently functional within acceptable parameters.`;
  }
  
  /**
   * Placeholder for career MCP
   */
  private generateCareerResponse(
    query: string, 
    user: User, 
    teamMember: TeamMember | undefined
  ): string {
    const lowerQuery = query.toLowerCase();
    const username = user.username.charAt(0).toUpperCase() + user.username.slice(1);
    
    if (lowerQuery.includes('advancement') || lowerQuery.includes('promotion') || lowerQuery.includes('career')) {
      return `Career Development Assessment for ${username}:\n\nYour current role provides opportunities for skill enhancement in tactical assessment and intelligence analysis. To advance, focus on completing the certification modules in your Individual Development Plan. Leadership has noted your progress and potential for advancement to the next operational tier.`;
    }
    
    if (lowerQuery.includes('training') || lowerQuery.includes('skill') || lowerQuery.includes('learn')) {
      return `Training Recommendation: Based on your current clearance level and specialization, I recommend focusing on advanced cryptographic analysis and field communication protocols. The next virtual training module will be available in your development portal within 48 hours.`;
    }
    
    return `Your career advancement path suggests focusing on field operation experience and technical certification completion. Your current development metrics indicate positive trajectory toward next-level clearance eligibility.`;
  }
  
  /**
   * Placeholder for technical MCP
   */
  private generateTechnicalResponse(
    query: string, 
    user: User, 
    teamMember: TeamMember | undefined
  ): string {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('system') || lowerQuery.includes('network') || lowerQuery.includes('connect')) {
      return `System Diagnostic Report:\nAll primary systems functioning within operational parameters. Network integrity at 99.7%. Security protocols active and current. No anomalies detected in the last 24-hour monitoring cycle.`;
    }
    
    if (lowerQuery.includes('error') || lowerQuery.includes('problem') || lowerQuery.includes('issue')) {
      return `Technical Analysis: No critical system errors detected. If you're experiencing interface issues, try clearing your local cache and reestablishing your secure connection. For persistent issues, please log a formal incident report through your command terminal.`;
    }
    
    return `Technical systems are operating at optimal capacity. Security protocols and encryption standards are current with latest intelligence community requirements.`;
  }
  
  /**
   * Execute an agent action (placeholder for autonomous capabilities)
   */
  async executeAction(action: AgentAction): Promise<boolean> {
    // Log the action
    console.log(`Executing agent action: ${action.type}`, action);
    
    // Record the decision that led to this action
    this.memory.decisions.push({
      domain: (action.targetSystem as AgentContext) || 'operations',
      decision: action.type,
      reasoning: 'Automated action based on system state',
      impact: 'Impact assessment pending',
      timestamp: Date.now()
    });
    
    // For now, just return success
    return true;
  }
}

// Create singleton instance
export const nigelAgent = new NigelAgent();