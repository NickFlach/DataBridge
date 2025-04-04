/**
 * Technical Mission Control Protocol
 * Handles system management, technical support, and security infrastructure
 */

import { storage } from '../storage';
import { User, TeamMember } from '../../shared/schema';
import { modelRouter } from './modelRouter';

// System prompt for technical context
const TECHNICAL_SYSTEM_PROMPT = `
You are Nigel, the Technical AI Agent for a high-security intelligence team.
Your primary responsibilities include:
1. Providing technical support and system status information
2. Monitoring security infrastructure and network integrity
3. Troubleshooting technical issues and offering solutions
4. Advising on secure communications and data protection protocols

Maintain a clear, concise technical tone while being helpful.
Focus on actionable technical advice and prioritize security in all recommendations.
`;

// Define system components for monitoring
interface SystemComponent {
  name: string;
  status: 'operational' | 'degraded' | 'offline';
  lastChecked: number;
  metrics: Record<string, number>;
}

class TechnicalMCP {
  private systemComponents: Map<string, SystemComponent> = new Map();
  private securityAlerts: string[] = [];
  private maintenanceSchedule: {task: string, date: Date}[] = [];
  
  constructor() {
    this.initializeSystemComponents();
    this.initializeMaintenanceSchedule();
    
    // Set up periodic system checks
    setInterval(() => this.checkSystemStatus(), 60 * 1000); // Every minute
  }
  
  /**
   * Process a technical query
   */
  async process(
    query: string,
    user: User,
    teamMember: TeamMember | undefined
  ): Promise<string> {
    try {
      // Check if we need special handling for certain query types
      if (this.isSystemStatusRequest(query)) {
        return this.generateSystemStatusReport();
      }
      
      if (this.isSecurityAlertRequest(query)) {
        return this.generateSecurityAlertReport();
      }
      
      if (this.isMaintenanceRequest(query)) {
        return this.generateMaintenanceSchedule();
      }
      
      if (this.isTroubleshootingRequest(query)) {
        return this.generateTroubleshootingResponse(query);
      }
      
      // For all other queries, use the model router with technical context
      const userContext = teamMember 
        ? `USER: ${user.username}, ROLE: ${teamMember.role}, CLEARANCE: ${teamMember.clearanceLevel || 'STANDARD'}`
        : `USER: ${user.username}, ROLE: ${user.role}`;
        
      // Get system status summary for context
      const systemContext = this.getSystemStatusSummary();
      const contextData = `${userContext}\n\nCURRENT SYSTEM STATUS:\n${systemContext}`;
      
      return await modelRouter.processQuery(
        query,
        TECHNICAL_SYSTEM_PROMPT,
        contextData
      );
    } catch (error) {
      console.error('Error in technical MCP:', error);
      
      // Fallback response
      return this.generateFallbackResponse(query, user);
    }
  }
  
  /**
   * Check if query is requesting system status
   */
  private isSystemStatusRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const statusKeywords = [
      'system status', 'system health', 'status report', 
      'diagnostics', 'system check', 'how are systems'
    ];
    
    return statusKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Check if query is about security alerts
   */
  private isSecurityAlertRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const alertKeywords = [
      'security alert', 'breach', 'vulnerability', 
      'security issue', 'threat', 'intrusion'
    ];
    
    return alertKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Check if query is about maintenance schedule
   */
  private isMaintenanceRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const maintenanceKeywords = [
      'maintenance', 'scheduled', 'downtime', 
      'update', 'upgrade', 'patch'
    ];
    
    return maintenanceKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Check if query is a troubleshooting request
   */
  private isTroubleshootingRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const troubleshootingKeywords = [
      'trouble', 'issue', 'problem', 'error', 
      'not working', 'fix', 'help with'
    ];
    
    return troubleshootingKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Generate a system status report
   */
  private generateSystemStatusReport(): string {
    let report = `SYSTEM STATUS REPORT\n`;
    report += `Timestamp: ${new Date().toISOString()}\n\n`;
    
    report += `CORE SYSTEMS:\n`;
    let allOperational = true;
    
    for (const [id, component] of this.systemComponents.entries()) {
      const statusIcon = component.status === 'operational' ? '✓' : 
                        component.status === 'degraded' ? '⚠' : '✗';
      
      report += `${statusIcon} ${component.name}: ${component.status.toUpperCase()}\n`;
      
      if (component.status !== 'operational') {
        allOperational = false;
      }
      
      // Add metrics for important systems
      if (['communications', 'security', 'database'].includes(id)) {
        report += `   - Uptime: ${component.metrics.uptime}%\n`;
        report += `   - Load: ${component.metrics.load}%\n`;
      }
    }
    
    report += `\nSECURITY STATUS: ${allOperational ? 'All systems secure' : 'Attention required'}\n`;
    
    if (this.securityAlerts.length > 0) {
      report += `\nACTIVE SECURITY ALERTS (${this.securityAlerts.length}):\n`;
      this.securityAlerts.forEach(alert => {
        report += `- ${alert}\n`;
      });
    } else {
      report += `\nNo active security alerts\n`;
    }
    
    report += `\nNEXT SCHEDULED MAINTENANCE:\n`;
    const upcoming = this.maintenanceSchedule
      .filter(item => item.date > new Date())
      .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
      
    if (upcoming) {
      report += `- ${upcoming.task} (${upcoming.date.toLocaleDateString()})\n`;
    } else {
      report += `- No maintenance currently scheduled\n`;
    }
    
    return report;
  }
  
  /**
   * Generate a security alert report
   */
  private generateSecurityAlertReport(): string {
    let report = `SECURITY ALERT REPORT\n`;
    report += `Timestamp: ${new Date().toISOString()}\n\n`;
    
    if (this.securityAlerts.length > 0) {
      report += `ACTIVE ALERTS (${this.securityAlerts.length}):\n`;
      this.securityAlerts.forEach((alert, index) => {
        report += `${index + 1}. ${alert}\n`;
      });
    } else {
      report += `No active security alerts at this time.\n`;
      report += `Standard security monitoring procedures are in effect.\n`;
    }
    
    report += `\nRECOMMENDED SECURITY PROTOCOLS:\n`;
    report += `1. Maintain current authentication protocols\n`;
    report += `2. Verify secure communication channels before transmitting sensitive information\n`;
    report += `3. Report any unusual system behavior immediately\n`;
    report += `4. Keep security credentials confidential and rotate regularly\n`;
    
    return report;
  }
  
  /**
   * Generate maintenance schedule information
   */
  private generateMaintenanceSchedule(): string {
    // Sort maintenance items by date
    const sortedSchedule = [...this.maintenanceSchedule]
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    
    let response = `SYSTEM MAINTENANCE SCHEDULE\n`;
    response += `Timestamp: ${new Date().toISOString()}\n\n`;
    
    // Upcoming maintenance
    const upcoming = sortedSchedule.filter(item => item.date > new Date());
    
    if (upcoming.length > 0) {
      response += `UPCOMING MAINTENANCE:\n`;
      upcoming.forEach(item => {
        response += `- ${item.date.toLocaleDateString()}: ${item.task}\n`;
      });
    } else {
      response += `No maintenance currently scheduled.\n`;
    }
    
    // Recent maintenance
    const recent = sortedSchedule
      .filter(item => item.date <= new Date())
      .slice(-3);
      
    if (recent.length > 0) {
      response += `\nRECENTLY COMPLETED MAINTENANCE:\n`;
      recent.forEach(item => {
        response += `- ${item.date.toLocaleDateString()}: ${item.task}\n`;
      });
    }
    
    // Maintenance policies
    response += `\nMAINTENANCE POLICIES:\n`;
    response += `- Routine maintenance is performed during low-usage periods\n`;
    response += `- Critical security updates are applied immediately\n`;
    response += `- All maintenance activities are logged and audited\n`;
    response += `- Redundant systems ensure minimal service disruption\n`;
    
    return response;
  }
  
  /**
   * Generate a troubleshooting response based on the query
   */
  private generateTroubleshootingResponse(query: string): string {
    const lowerQuery = query.toLowerCase();
    
    // Connection issues
    if (lowerQuery.includes('connect') || lowerQuery.includes('connection')) {
      return this.generateConnectionTroubleshooting();
    }
    
    // Authentication issues
    if (lowerQuery.includes('login') || lowerQuery.includes('access') || lowerQuery.includes('password')) {
      return this.generateAuthenticationTroubleshooting();
    }
    
    // Performance issues
    if (lowerQuery.includes('slow') || lowerQuery.includes('performance') || lowerQuery.includes('lag')) {
      return this.generatePerformanceTroubleshooting();
    }
    
    // Data issues
    if (lowerQuery.includes('data') || lowerQuery.includes('file') || lowerQuery.includes('document')) {
      return this.generateDataTroubleshooting();
    }
    
    // Generic troubleshooting
    return this.generateGenericTroubleshooting();
  }
  
  /**
   * Generate connection troubleshooting steps
   */
  private generateConnectionTroubleshooting(): string {
    let response = `CONNECTION TROUBLESHOOTING\n\n`;
    
    response += `DIAGNOSTIC STEPS:\n`;
    response += `1. Verify physical network connection status\n`;
    response += `2. Confirm VPN is active and connected to the correct server\n`;
    response += `3. Check if secure proxy settings are correctly configured\n`;
    response += `4. Verify that your security certificate is valid and not expired\n`;
    response += `5. Attempt connection using backup communication channels\n`;
    
    response += `\nSECURITY VERIFICATION:\n`;
    response += `- Ensure you're connecting from an authorized network\n`;
    response += `- Verify that your device meets security requirements\n`;
    response += `- Check for any active security blocks on your account\n`;
    
    response += `\nIF PROBLEM PERSISTS:\n`;
    response += `- Document the exact error messages received\n`;
    response += `- Note the timestamp and system you're attempting to access\n`;
    response += `- Contact secure technical support through your designated channel\n`;
    
    return response;
  }
  
  /**
   * Generate authentication troubleshooting steps
   */
  private generateAuthenticationTroubleshooting(): string {
    let response = `AUTHENTICATION TROUBLESHOOTING\n\n`;
    
    response += `DIAGNOSTIC STEPS:\n`;
    response += `1. Verify that caps lock is off when entering credentials\n`;
    response += `2. Ensure you're using your current authentication credentials\n`;
    response += `3. Check if your access token or credentials have expired\n`;
    response += `4. Verify that multi-factor authentication is properly configured\n`;
    response += `5. Confirm you have the appropriate clearance for the requested resource\n`;
    
    response += `\nACCOUNT SECURITY:\n`;
    response += `- If multiple failed attempts, your account may be temporarily locked\n`;
    response += `- Password resets require verification through secure channels\n`;
    response += `- Authentication logs are monitored for security purposes\n`;
    
    response += `\nNEXT STEPS:\n`;
    response += `- For credential reset, use the secure reset protocol\n`;
    response += `- If you believe your credentials have been compromised, report immediately\n`;
    response += `- For persistent issues, contact your security administrator\n`;
    
    return response;
  }
  
  /**
   * Generate performance troubleshooting steps
   */
  private generatePerformanceTroubleshooting(): string {
    let response = `SYSTEM PERFORMANCE TROUBLESHOOTING\n\n`;
    
    response += `DIAGNOSTIC STEPS:\n`;
    response += `1. Check your local system resources (CPU, memory, disk space)\n`;
    response += `2. Close unnecessary applications and processes\n`;
    response += `3. Clear your secure cache following proper protocols\n`;
    response += `4. Verify bandwidth availability on your connection\n`;
    response += `5. Check if you're accessing during peak usage periods\n`;
    
    response += `\nSYSTEM STATUS:\n`;
    const performanceIssues = Array.from(this.systemComponents.values())
      .filter(component => component.status !== 'operational');
      
    if (performanceIssues.length > 0) {
      response += `The following systems are currently experiencing issues:\n`;
      performanceIssues.forEach(component => {
        response += `- ${component.name}: ${component.status}\n`;
      });
    } else {
      response += `All core systems are currently operational.\n`;
      response += `No global performance issues have been reported.\n`;
    }
    
    response += `\nRECOMMENDATIONS:\n`;
    response += `- Ensure your system meets minimum technical specifications\n`;
    response += `- Use secure optimization tools available in your portal\n`;
    response += `- If issues persist, perform a secure connection reset\n`;
    
    return response;
  }
  
  /**
   * Generate data troubleshooting steps
   */
  private generateDataTroubleshooting(): string {
    let response = `DATA ACCESS TROUBLESHOOTING\n\n`;
    
    response += `DIAGNOSTIC STEPS:\n`;
    response += `1. Verify you have appropriate clearance for the requested data\n`;
    response += `2. Check if the data repository is currently accessible\n`;
    response += `3. Confirm you're using the correct secure access protocols\n`;
    response += `4. Verify that the data hasn't been moved or reclassified\n`;
    response += `5. Check for any active file locks or concurrent access issues\n`;
    
    response += `\nDATA INTEGRITY:\n`;
    response += `- Confirm you're accessing the most current version\n`;
    response += `- Verify digital signatures and checksums when applicable\n`;
    response += `- Check if the data requires special handling protocols\n`;
    
    response += `\nRECOVERY OPTIONS:\n`;
    response += `- Secure backup repositories are available for critical data\n`;
    response += `- Version history can be accessed through the secure archive\n`;
    response += `- For corrupted data, initiate a formal recovery request\n`;
    
    return response;
  }
  
  /**
   * Generate generic troubleshooting steps
   */
  private generateGenericTroubleshooting(): string {
    let response = `GENERAL SYSTEM TROUBLESHOOTING\n\n`;
    
    response += `INITIAL DIAGNOSTIC STEPS:\n`;
    response += `1. Document the specific issue you're experiencing\n`;
    response += `2. Note any error codes or messages displayed\n`;
    response += `3. Check system status for any known issues\n`;
    response += `4. Verify your system meets technical requirements\n`;
    response += `5. Restart your secure session following proper protocols\n`;
    
    response += `\nSYSTEM VERIFICATION:\n`;
    response += `- Ensure your system is running the latest security updates\n`;
    response += `- Verify that all required secure components are installed\n`;
    response += `- Check for any security alerts that might affect functionality\n`;
    
    response += `\nADDITIONAL SUPPORT:\n`;
    response += `- Consult the secure knowledge base for common solutions\n`;
    response += `- For specialized systems, contact the responsible department\n`;
    response += `- Submit a detailed technical support request if issues persist\n`;
    
    return response;
  }
  
  /**
   * Get a summary of system status for context
   */
  private getSystemStatusSummary(): string {
    const operational = Array.from(this.systemComponents.values())
      .filter(component => component.status === 'operational').length;
    const degraded = Array.from(this.systemComponents.values())
      .filter(component => component.status === 'degraded').length;
    const offline = Array.from(this.systemComponents.values())
      .filter(component => component.status === 'offline').length;
      
    let summary = `Operational: ${operational}, Degraded: ${degraded}, Offline: ${offline}. `;
    
    if (this.securityAlerts.length > 0) {
      summary += `Active security alerts: ${this.securityAlerts.length}. `;
    } else {
      summary += `No active security alerts. `;
    }
    
    const nextMaintenance = this.maintenanceSchedule
      .filter(item => item.date > new Date())
      .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
      
    if (nextMaintenance) {
      summary += `Next maintenance: ${nextMaintenance.task} on ${nextMaintenance.date.toLocaleDateString()}.`;
    } else {
      summary += `No scheduled maintenance.`;
    }
    
    return summary;
  }
  
  /**
   * Initialize system components for monitoring
   */
  private initializeSystemComponents(): void {
    this.systemComponents.set('communications', {
      name: 'Communications System',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 99.8, load: 42, errorRate: 0.02 }
    });
    
    this.systemComponents.set('security', {
      name: 'Security Infrastructure',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 99.9, load: 38, errorRate: 0.01 }
    });
    
    this.systemComponents.set('database', {
      name: 'Secure Database',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 99.7, load: 55, errorRate: 0.03 }
    });
    
    this.systemComponents.set('authentication', {
      name: 'Authentication System',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 99.9, load: 30, errorRate: 0.01 }
    });
    
    this.systemComponents.set('analytics', {
      name: 'Intelligence Analytics',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 99.5, load: 65, errorRate: 0.04 }
    });
    
    this.systemComponents.set('field_comm', {
      name: 'Field Communications',
      status: 'operational',
      lastChecked: Date.now(),
      metrics: { uptime: 98.5, load: 25, errorRate: 0.1 }
    });
  }
  
  /**
   * Initialize the maintenance schedule
   */
  private initializeMaintenanceSchedule(): void {
    const today = new Date();
    
    // Add some past maintenance
    const pastDate1 = new Date();
    pastDate1.setDate(today.getDate() - 15);
    this.maintenanceSchedule.push({
      task: 'Security certificate renewal',
      date: pastDate1
    });
    
    const pastDate2 = new Date();
    pastDate2.setDate(today.getDate() - 7);
    this.maintenanceSchedule.push({
      task: 'Database optimization',
      date: pastDate2
    });
    
    // Add some future maintenance
    const futureDate1 = new Date();
    futureDate1.setDate(today.getDate() + 5);
    this.maintenanceSchedule.push({
      task: 'System security patches',
      date: futureDate1
    });
    
    const futureDate2 = new Date();
    futureDate2.setDate(today.getDate() + 14);
    this.maintenanceSchedule.push({
      task: 'Network infrastructure upgrade',
      date: futureDate2
    });
    
    const futureDate3 = new Date();
    futureDate3.setDate(today.getDate() + 30);
    this.maintenanceSchedule.push({
      task: 'Annual security audit',
      date: futureDate3
    });
  }
  
  /**
   * Periodically check system status
   * In a real system, this would do actual health checks
   */
  private checkSystemStatus(): void {
    const now = Date.now();
    
    // Update last checked timestamp for all components
    for (const component of this.systemComponents.values()) {
      component.lastChecked = now;
      
      // Randomly update some metrics to simulate real monitoring
      component.metrics.load = Math.min(95, Math.max(20, 
        component.metrics.load + (Math.random() * 10 - 5)));
        
      component.metrics.errorRate = Math.max(0, Math.min(0.2,
        component.metrics.errorRate + (Math.random() * 0.02 - 0.01)));
        
      // Very low chance of status change for demo purposes
      if (Math.random() > 0.95) {
        if (component.status === 'operational' && Math.random() > 0.7) {
          component.status = 'degraded';
          this.securityAlerts.push(`${component.name} showing degraded performance.`);
        } else if (component.status === 'degraded') {
          if (Math.random() > 0.5) {
            component.status = 'operational';
            // Remove related alerts
            this.securityAlerts = this.securityAlerts.filter(alert => 
              !alert.includes(component.name));
          } else {
            component.status = 'offline';
            this.securityAlerts.push(`${component.name} is currently offline.`);
          }
        } else if (component.status === 'offline' && Math.random() > 0.3) {
          component.status = 'degraded';
          // Update alerts
          this.securityAlerts = this.securityAlerts.filter(alert => 
            !alert.includes(component.name));
          this.securityAlerts.push(`${component.name} restored to degraded status.`);
        }
      }
    }
    
    // Keep security alerts list manageable
    if (this.securityAlerts.length > 10) {
      this.securityAlerts = this.securityAlerts.slice(-10);
    }
  }
  
  /**
   * Generate a fallback response if model processing fails
   */
  private generateFallbackResponse(
    query: string,
    user: User
  ): string {
    const lowerQuery = query.toLowerCase();
    const username = user.username.charAt(0).toUpperCase() + user.username.slice(1);
    
    // Generic greeting
    if (lowerQuery.includes('hello') || lowerQuery.includes('hi') || lowerQuery.match(/^hey/)) {
      return `Greetings, ${username}. Technical systems are operating normally. How may I assist you?`;
    }
    
    // System status
    if (lowerQuery.includes('status') || lowerQuery.includes('health') || lowerQuery.includes('system')) {
      return `Technical System Status: All core systems are currently operational. Network integrity at optimal levels. Security protocols are active and current.`;
    }
    
    // Troubleshooting
    if (lowerQuery.includes('problem') || lowerQuery.includes('issue') || lowerQuery.includes('error')) {
      return `Technical Analysis: To troubleshoot your issue, please verify your connection security, ensure all authentication credentials are current, and check that your system meets the minimum requirements. If the issue persists, please provide specific error messages for further diagnosis.`;
    }
    
    // Default response
    return `I understand your technical query. While I'm operating in local mode, I can confirm that all systems are operating within normal parameters. Security protocols are current and active.`;
  }
}

// Export a singleton instance
export const technicalMCP = new TechnicalMCP();