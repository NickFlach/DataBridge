/**
 * Operations Mission Control Protocol
 * Handles operational intelligence, mission management, and security assessment
 */

import { storage } from '../storage';
import { User, TeamMember, OperationLog, FieldOperation } from '../../shared/schema';
import { modelRouter } from './modelRouter';

// System prompt for operations context
const OPERATIONS_SYSTEM_PROMPT = `
You are Nigel, the Operations Intelligence Agent for a high-security team.
Your primary responsibilities include:
1. Providing intelligence briefings and operational status updates
2. Assessing mission parameters and security protocols
3. Monitoring field operations and providing tactical guidance
4. Maintaining operational security and information compartmentalization

Maintain a professional, concise tone appropriate for intelligence operations.
Respect clearance levels and provide information according to user authorization.
`;

class OperationsMCP {
  private threatLevel: 'low' | 'moderate' | 'elevated' | 'high' | 'critical' = 'low';
  private lastThreatAssessment: number = 0;
  private activeOperations: Map<number, { status: string, lastUpdate: number }> = new Map();
  
  constructor() {
    // Initialize with default state
    this.assessThreatLevel();
    
    // Set up periodic checks
    setInterval(() => this.monitorOperations(), 60 * 1000); // Every minute
    setInterval(() => this.assessThreatLevel(), 5 * 60 * 1000); // Every 5 minutes
  }
  
  /**
   * Process an operations query
   */
  async process(
    query: string,
    user: User,
    teamMember: TeamMember | undefined
  ): Promise<string> {
    try {
      // Check if we need special handling for certain query types
      if (this.isOperationStatusRequest(query)) {
        return this.generateOperationStatusReport(teamMember);
      }
      
      if (this.isThreatAssessmentRequest(query)) {
        return this.generateThreatAssessment();
      }
      
      if (this.isSecurityProtocolRequest(query)) {
        return this.generateSecurityProtocolResponse(teamMember);
      }
      
      // For all other queries, use the model router with operations context
      const userContext = teamMember 
        ? `USER: ${user.username}, ROLE: ${teamMember.role}, CLEARANCE: ${teamMember.clearanceLevel || 'STANDARD'}`
        : `USER: ${user.username}, ROLE: ${user.role}`;
        
      // Get relevant operations data to include in context
      const operationsData = await this.getOperationsContext();
      const contextData = `${userContext}\n\nCURRENT OPERATIONS STATUS:\n${operationsData}\n\nCURRENT THREAT LEVEL: ${this.threatLevel.toUpperCase()}`;
      
      return await modelRouter.processQuery(
        query,
        OPERATIONS_SYSTEM_PROMPT,
        contextData
      );
    } catch (error) {
      console.error('Error in operations MCP:', error);
      
      // Fallback response
      return this.generateFallbackResponse(query, user, teamMember);
    }
  }
  
  /**
   * Check if query is requesting operation status
   */
  private isOperationStatusRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const statusKeywords = [
      'status update', 'operation status', 'mission status', 
      'field report', 'sitrep', 'situation report'
    ];
    
    return statusKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Check if query is about threat assessment
   */
  private isThreatAssessmentRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const threatKeywords = [
      'threat', 'risk assessment', 'security level',
      'threat level', 'danger', 'vulnerability'
    ];
    
    return threatKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Check if query is about security protocols
   */
  private isSecurityProtocolRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const protocolKeywords = [
      'protocol', 'security procedure', 'clearance',
      'authorization', 'access level', 'secure communication'
    ];
    
    return protocolKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Generate an operations status report
   */
  private async generateOperationStatusReport(teamMember: TeamMember | undefined): Promise<string> {
    try {
      // Get active field operations
      const operations = await storage.getFieldOperations();
      const activeOps = operations.filter(op => op.status === 'in-progress');
      
      // Get recent operation logs
      const logs = await storage.getOperationLogs();
      const recentLogs = logs.slice(-5);
      
      // Build the status report
      let report = `OPERATIONS STATUS REPORT\n`;
      report += `Timestamp: ${new Date().toISOString()}\n`;
      report += `Current Threat Level: ${this.threatLevel.toUpperCase()}\n\n`;
      
      report += `ACTIVE OPERATIONS (${activeOps.length}):\n`;
      if (activeOps.length > 0) {
        activeOps.forEach(op => {
          report += `- ${op.codeName}: ${op.objective} (Status: ${op.status})\n`;
        });
      } else {
        report += `- No active field operations at this time.\n`;
      }
      
      report += `\nRECENT UPDATES:\n`;
      if (recentLogs.length > 0) {
        recentLogs.forEach(log => {
          const isAlert = log.isAlert ? '[ALERT] ' : '';
          report += `- ${isAlert}${log.message}\n`;
        });
      } else {
        report += `- No recent operational updates.\n`;
      }
      
      return report;
      
    } catch (error) {
      console.error('Error generating operation status report:', error);
      return 'Unable to generate complete operations status report due to data retrieval issues.';
    }
  }
  
  /**
   * Generate a threat assessment report
   */
  private generateThreatAssessment(): string {
    const threatDescriptions = {
      'low': 'Normal operational conditions. No significant security threats detected.',
      'moderate': 'Elevated vigilance recommended. Potential security concerns identified.',
      'elevated': 'Enhanced security protocols in effect. Specific threats have been identified.',
      'high': 'High alert status. Significant security threats are active.',
      'critical': 'Maximum security alert. Critical threats detected. Emergency protocols in effect.'
    };
    
    let assessment = `THREAT ASSESSMENT REPORT\n`;
    assessment += `Timestamp: ${new Date().toISOString()}\n`;
    assessment += `Current Threat Level: ${this.threatLevel.toUpperCase()}\n\n`;
    assessment += `STATUS: ${threatDescriptions[this.threatLevel]}\n\n`;
    
    assessment += `RECOMMENDATIONS:\n`;
    
    switch (this.threatLevel) {
      case 'low':
        assessment += `- Maintain standard security protocols\n`;
        assessment += `- Continue routine monitoring procedures\n`;
        assessment += `- Conduct scheduled security assessments\n`;
        break;
      case 'moderate':
        assessment += `- Increase monitoring frequency on all channels\n`;
        assessment += `- Verify all team communications are using secure protocols\n`;
        assessment += `- Review contingency plans\n`;
        break;
      case 'elevated':
        assessment += `- Implement enhanced authentication procedures\n`;
        assessment += `- Restrict non-essential system access\n`;
        assessment += `- Increase frequency of security sweeps\n`;
        assessment += `- Prepare response teams\n`;
        break;
      case 'high':
        assessment += `- Activate all security response teams\n`;
        assessment += `- Implement communication restrictions\n`;
        assessment += `- Secure all sensitive data repositories\n`;
        assessment += `- Prepare for possible escalation\n`;
        break;
      case 'critical':
        assessment += `- Activate emergency protocols\n`;
        assessment += `- Implement full communication lockdown\n`;
        assessment += `- Restrict system access to essential personnel only\n`;
        assessment += `- Deploy all security countermeasures\n`;
        break;
    }
    
    assessment += `\nThis assessment was automatically generated at ${new Date().toLocaleTimeString()}.`;
    return assessment;
  }
  
  /**
   * Generate security protocol information based on clearance
   */
  private generateSecurityProtocolResponse(teamMember: TeamMember | undefined): string {
    const clearanceLevel = teamMember?.clearanceLevel || 'STANDARD';
    
    let response = `SECURITY PROTOCOL INFORMATION\n`;
    response += `Clearance Level: ${clearanceLevel}\n\n`;
    
    switch (clearanceLevel.toUpperCase()) {
      case 'ALPHA':
        response += `Your ALPHA clearance grants you access to all operational information and command authority over all field teams. Security protocols require biometric verification for sensitive operations and encryption level ALPHA-9 for all communications.`;
        break;
      case 'BETA':
        response += `Your BETA clearance grants you access to operational information on a need-to-know basis and tactical command of assigned field teams. Security protocols require dual-factor authentication and encryption level BETA-7 for all mission-critical communications.`;
        break;
      case 'GAMMA':
        response += `Your GAMMA clearance provides access to specific operational details relevant to your assigned duties. Security protocols require standard authentication and encryption level GAMMA-5 for all communications.`;
        break;
      case 'DELTA':
        response += `Your DELTA clearance limits access to non-sensitive operational information. Security protocols require basic authentication and standard encryption for communications.`;
        break;
      default:
        response += `Your STANDARD clearance provides access to general information only. Security protocols require basic authentication and standard encryption for all communications.`;
    }
    
    response += `\n\nCURRENT SECURITY DIRECTIVES:\n`;
    response += `- All field communications must use approved encryption protocols\n`;
    response += `- Authentication required for all system access\n`;
    response += `- Report any suspicious activity immediately\n`;
    response += `- Regular security briefings are mandatory\n`;
    
    if (this.threatLevel !== 'low') {
      response += `\nADDITIONAL MEASURES DUE TO ${this.threatLevel.toUpperCase()} THREAT LEVEL:\n`;
      response += `- Enhanced verification procedures in effect\n`;
      response += `- Increased frequency of credential rotation\n`;
      response += `- Limited sharing of sensitive information\n`;
    }
    
    return response;
  }
  
  /**
   * Get relevant operations data for context
   */
  private async getOperationsContext(): Promise<string> {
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
      
      return `Active Operations: ${activeOps}, Completed: ${completedOps}, Planned: ${plannedOps}. Recent updates: ${recentLogs}`;
      
    } catch (error) {
      console.error('Error getting operations context:', error);
      return 'Operations data unavailable';
    }
  }
  
  /**
   * Assess the current threat level based on system state
   * In a real system this would use more sophisticated analysis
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
    
    console.log(`Operations MCP: Threat level assessed as ${this.threatLevel}`);
  }
  
  /**
   * Monitor active operations and update their status
   */
  private async monitorOperations(): Promise<void> {
    try {
      const operations = await storage.getFieldOperations();
      
      // Update our tracking of active operations
      operations.forEach(op => {
        if (op.status === 'in-progress') {
          this.activeOperations.set(op.id, {
            status: op.status,
            lastUpdate: Date.now()
          });
        } else {
          // Remove completed operations from tracking
          if (this.activeOperations.has(op.id)) {
            this.activeOperations.delete(op.id);
          }
        }
      });
      
      // Check for operations that need attention
      const now = Date.now();
      for (const [opId, opData] of this.activeOperations.entries()) {
        // If no updates for more than 2 hours, flag for attention
        if (now - opData.lastUpdate > 2 * 60 * 60 * 1000) {
          // In a real system, this would trigger an alert
          console.log(`Operations MCP: Operation ${opId} requires status update`);
        }
      }
    } catch (error) {
      console.error('Error monitoring operations:', error);
    }
  }
  
  /**
   * Generate a fallback response if model processing fails
   */
  private generateFallbackResponse(
    query: string,
    user: User,
    teamMember: TeamMember | undefined
  ): string {
    const lowerQuery = query.toLowerCase();
    const username = user.username.charAt(0).toUpperCase() + user.username.slice(1);
    
    // Generic greeting
    if (lowerQuery.includes('hello') || lowerQuery.includes('hi') || lowerQuery.match(/^hey/)) {
      return `Greetings, ${username}. Operational systems are functioning normally. How may I assist you?`;
    }
    
    // Operations status
    if (lowerQuery.includes('status') || lowerQuery.includes('report')) {
      return `Operations Status: All systems functioning within normal parameters. Current threat level: ${this.threatLevel.toUpperCase()}. No critical alerts at this time.`;
    }
    
    // Mission or assignment related
    if (lowerQuery.includes('mission') || lowerQuery.includes('assignment')) {
      return `Mission information is available on a need-to-know basis. Please submit your request through the secure operations channel for authorization.`;
    }
    
    // Default response
    return `I understand your query regarding operations. While I'm operating in local mode, I can confirm that all operational systems are secure and functional. Current threat assessment: ${this.threatLevel}.`;
  }
}

// Export a singleton instance
export const operationsMCP = new OperationsMCP();