/**
 * =========================================================================
 * OPERATIONAL COMMAND PROTOCOL (OCP) - AGENT ACTION SYSTEM
 * =========================================================================
 * 
 * The Operational Command Protocol is responsible for:
 * 1. Executing domain-specific actions based on user queries
 * 2. Interfacing with system resources and data
 * 3. Managing agent autonomous behaviors
 * 4. Collecting and organizing contextual data for the MCP
 * 
 * This protocol acts as the "hands" of the Nigel Agent system, performing
 * concrete actions and gathering relevant data based on the context
 * determined by the Model Context Protocol.
 * =========================================================================
 */

import { storage } from '../storage';
import { User, TeamMember, OperationLog, FieldOperation, DevelopmentPlan } from '../../shared/schema';
import { AgentContext } from './index';
import { operationsMCP } from './operations';
import { careerMCP } from './career';
import { technicalMCP } from './technical';

// Define system components for monitoring
interface SystemComponent {
  name: string;
  status: 'operational' | 'degraded' | 'offline';
  lastChecked: number;
  metrics: Record<string, number>;
}

export class OperationalCommandProtocol {
  // System state tracking
  private threatLevel: 'low' | 'moderate' | 'elevated' | 'high' | 'critical' = 'low';
  private lastThreatAssessment: number = 0;
  private activeOperations: Map<number, { status: string, lastUpdate: number }> = new Map();
  private systemComponents: Map<string, SystemComponent> = new Map();
  private securityAlerts: string[] = [];
  
  constructor() {
    this.initializeSystemState();
    
    // Set up periodic checks
    setInterval(() => this.monitorSystems(), 60 * 1000); // Every minute
  }
  
  /**
   * Execute operations in the appropriate context based on user query
   */
  async executeCommand(
    query: string,
    context: AgentContext,
    user: User,
    teamMember: TeamMember | undefined
  ): Promise<string> {
    console.log(`OCP executing command in ${context} context`);
    
    try {
      // Route to the appropriate context handler
      switch (context) {
        case 'operations':
          return await operationsMCP.processQuery(query, user, teamMember, await this.getOperationsContextData());
          
        case 'career':
          return await careerMCP.processQuery(query, user, teamMember, await this.getCareerContextData(teamMember));
          
        case 'technical':
          return await technicalMCP.processQuery(query, user, teamMember, this.getTechnicalContextData());
          
        default:
          throw new Error(`Unknown context: ${context}`);
      }
    } catch (error) {
      console.error(`Error executing OCP command in ${context} context:`, error);
      return this.generateFallbackResponse(context, query, user, teamMember);
    }
  }
  
  /**
   * Gather context-specific data for MCP processing
   */
  async gatherContextData(
    context: AgentContext,
    user: User,
    teamMember: TeamMember | undefined
  ): Promise<string> {
    try {
      switch (context) {
        case 'operations':
          return await this.getOperationsContextData();
          
        case 'career':
          return await this.getCareerContextData(teamMember);
          
        case 'technical':
          return await this.getTechnicalContextData();
          
        default:
          return 'No specific context data available.';
      }
    } catch (error) {
      console.error(`Error gathering context data for ${context}:`, error);
      return `Unable to gather complete ${context} context data.`;
    }
  }
  
  /**
   * Initialize system state
   */
  private initializeSystemState(): void {
    // Set up initial threat level
    this.assessThreatLevel();
    
    // Initialize system components
    this.initializeSystemComponents();
  }
  
  /**
   * Initialize system components for monitoring
   */
  private initializeSystemComponents(): void {
    // Core infrastructure components
    this.systemComponents.set('communications', {
      name: 'Communications System',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 99.8, load: 22.4, errorRate: 0.01 }
    });
    
    this.systemComponents.set('security', {
      name: 'Security Infrastructure',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 100, load: 31.2, errorRate: 0 }
    });
    
    this.systemComponents.set('database', {
      name: 'Intelligence Database',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 99.9, load: 45.6, errorRate: 0.05 }
    });
    
    this.systemComponents.set('analytics', {
      name: 'Analytics Engine',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 98.7, load: 67.8, errorRate: 0.2 }
    });
    
    this.systemComponents.set('fieldComms', {
      name: 'Field Communications',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 97.5, load: 18.9, errorRate: 0.8 }
    });
  }
  
  /**
   * Monitor systems and update their status
   */
  private monitorSystems(): void {
    // Update threat level periodically
    if (Date.now() - this.lastThreatAssessment > 5 * 60 * 1000) { // Every 5 minutes
      this.assessThreatLevel();
    }
    
    // Update system components status
    for (const [id, component] of Array.from(this.systemComponents.entries())) {
      // In a real system, this would check actual system status
      // For demo purposes, we'll randomly update metrics and occasionally degrade status
      
      component.lastChecked = Date.now();
      
      // Update metrics with slight variations
      Object.keys(component.metrics).forEach(metric => {
        const currentValue = component.metrics[metric];
        const variation = (Math.random() * 4) - 2; // -2 to 2
        component.metrics[metric] = Math.max(0, Math.min(100, currentValue + variation));
      });
      
      // Occasionally degrade status for demo purposes
      if (Math.random() < 0.05) { // 5% chance
        if (component.status === 'operational') {
          component.status = 'degraded';
          this.securityAlerts.push(`${component.name} performance degraded at ${new Date().toISOString()}`);
        }
      } else if (Math.random() < 0.1 && component.status === 'degraded') { // 10% chance to restore degraded systems
        component.status = 'operational';
      }
      
      // Very rarely have a component go offline
      if (Math.random() < 0.01) { // 1% chance
        component.status = 'offline';
        this.securityAlerts.push(`ALERT: ${component.name} is offline at ${new Date().toISOString()}`);
      }
      
      // Update the component in the map
      this.systemComponents.set(id, component);
    }
    
    // Cap the number of security alerts
    if (this.securityAlerts.length > 10) {
      this.securityAlerts = this.securityAlerts.slice(-10);
    }
  }
  
  /**
   * Assess the current threat level
   */
  private assessThreatLevel(): void {
    this.lastThreatAssessment = Date.now();
    
    // For demo purposes, we'll use a simple random assessment
    // In a real system, this would analyze actual threat data
    const random = Math.random();
    
    if (random < 0.6) {
      this.threatLevel = 'low';
    } else if (random < 0.8) {
      this.threatLevel = 'moderate';
    } else if (random < 0.9) {
      this.threatLevel = 'elevated';
    } else if (random < 0.98) {
      this.threatLevel = 'high';
    } else {
      this.threatLevel = 'critical';
    }
    
    console.log(`OCP: Threat level assessed as ${this.threatLevel}`);
  }
  
  /**
   * Get operations context data for MCP
   */
  private async getOperationsContextData(): Promise<string> {
    try {
      const operations = await storage.getFieldOperations();
      const logs = await storage.getOperationLogs();
      
      // Format operations data
      const activeOps = operations.filter(op => op.status === 'in-progress').length;
      const completedOps = operations.filter(op => op.status === 'completed').length;
      const plannedOps = operations.filter(op => op.status === 'planned').length;
      
      // Format recent logs
      const recentLogs = logs.slice(-3).map(log => {
        const alert = log.isAlert ? '[ALERT] ' : '';
        return `${alert}${log.message}`;
      }).join('; ');
      
      return `THREAT LEVEL: ${this.threatLevel.toUpperCase()}\nOPERATIONS STATUS: Active Operations: ${activeOps}, Completed: ${completedOps}, Planned: ${plannedOps}.\nRECENT UPDATES: ${recentLogs || 'No recent updates'}`;
      
    } catch (error) {
      console.error('Error getting operations context data:', error);
      return `THREAT LEVEL: ${this.threatLevel.toUpperCase()}\nOperations data unavailable`;
    }
  }
  
  /**
   * Get career context data for MCP
   */
  private async getCareerContextData(teamMember: TeamMember | undefined): Promise<string> {
    if (!teamMember) {
      return 'No team member profile available.';
    }
    
    try {
      // Get development plans
      const plans = await storage.getDevelopmentPlans(teamMember.id);
      
      // Format plans data
      const activePlans = plans.filter(plan => plan.status !== 'completed').length;
      const completedPlans = plans.filter(plan => plan.status === 'completed').length;
      
      // Get recent plan details
      const recentPlans = plans.slice(0, 2).map(plan => {
        const status = plan.status === 'completed' ? 'Completed' : 'In Progress';
        return `${plan.title} (${status})`;
      }).join('; ');
      
      return `CAREER PROFILE: Role: ${teamMember.role || 'Unspecified'}, Clearance: ${teamMember.clearanceLevel || 'STANDARD'}\nDEVELOPMENT STATUS: Active Plans: ${activePlans}, Completed: ${completedPlans}\nCURRENT FOCUS: ${recentPlans || 'No defined focus areas'}`;
      
    } catch (error) {
      console.error('Error getting career context data:', error);
      return `CAREER PROFILE: Role: ${teamMember.role || 'Unspecified'}, Clearance: ${teamMember.clearanceLevel || 'STANDARD'}\nDevelopment data unavailable`;
    }
  }
  
  /**
   * Get technical context data for MCP
   */
  private getTechnicalContextData(): string {
    // Gather system status information
    const operationalCount = Array.from(this.systemComponents.values())
      .filter(comp => comp.status === 'operational').length;
      
    const degradedCount = Array.from(this.systemComponents.values())
      .filter(comp => comp.status === 'degraded').length;
      
    const offlineCount = Array.from(this.systemComponents.values())
      .filter(comp => comp.status === 'offline').length;
    
    // Format security alerts
    const recentAlerts = this.securityAlerts.slice(-2).join('; ');
    
    return `SYSTEM STATUS: ${operationalCount} operational, ${degradedCount} degraded, ${offlineCount} offline.\nSECURITY ALERTS: ${recentAlerts || 'No active alerts'}\nNETWORK STATUS: Secure communications active.`;
  }
  
  /**
   * Generate fallback responses for each context
   */
  private generateFallbackResponse(
    context: AgentContext,
    query: string,
    user: User,
    teamMember: TeamMember | undefined
  ): string {
    const agentName = teamMember?.codeName || "Agent";
    
    switch (context) {
      case 'operations':
        return `Operations Status: All systems functioning within normal parameters. Current threat level: ${this.threatLevel.toUpperCase()}. No critical alerts at this time.`;
        
      case 'career':
        return `Career Development Analysis: Your professional growth trajectory remains on track. Focus on completing current development plans and documenting field contributions.`;
        
      case 'technical':
        return `Technical Systems Status: ${Array.from(this.systemComponents.values()).filter(c => c.status === 'operational').length} of ${this.systemComponents.size} systems fully operational. All critical infrastructure secure.`;
        
      default:
        return `I understand your query. Operating in local mode with limited functionality. All systems secure.`;
    }
  }
}

// Export a singleton instance
export const ocp = new OperationalCommandProtocol();