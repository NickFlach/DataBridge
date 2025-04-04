/**
 * Career Development Mission Control Protocol
 * Handles professional growth, skill development tracking, and performance management
 */

import { storage } from '../storage';
import { User, TeamMember, DevelopmentPlan } from '../../shared/schema';
import { modelRouter } from './modelRouter';

// System prompt for career development context
const CAREER_SYSTEM_PROMPT = `
You are Nigel, the Career Development AI Agent for a high-security intelligence team.
Your primary responsibilities include:
1. Providing career guidance and development recommendations
2. Tracking professional growth and skill development
3. Assessing performance metrics and suggesting improvement areas
4. Creating personalized learning paths based on individual goals

Maintain a supportive yet professional tone. Focus on actionable recommendations.
Personalize advice based on the team member's specific role, experience, and clearance level.
`;

class CareerMCP {
  private skillMatrix: Map<string, string[]> = new Map();
  private careerPaths: Map<string, string[]> = new Map();
  
  constructor() {
    this.initializeSkillMatrix();
    this.initializeCareerPaths();
  }
  
  /**
   * Process a career development query
   */
  async process(
    query: string,
    user: User,
    teamMember: TeamMember | undefined
  ): Promise<string> {
    try {
      // Check if we need special handling for certain query types
      if (this.isSkillDevelopmentRequest(query)) {
        return this.generateSkillDevelopmentPlan(teamMember);
      }
      
      if (this.isCareerPathRequest(query)) {
        return this.generateCareerPathResponse(teamMember);
      }
      
      if (this.isPerformanceEvaluationRequest(query)) {
        return this.generatePerformanceEvaluation(teamMember);
      }
      
      // For all other queries, use the model router with career context
      const userContext = teamMember 
        ? `USER: ${user.username}, ROLE: ${teamMember.role}, CLEARANCE: ${teamMember.clearanceLevel || 'STANDARD'}`
        : `USER: ${user.username}, ROLE: ${user.role}`;
        
      // Get relevant career data to include in context
      const careerData = await this.getCareerContext(teamMember);
      const contextData = `${userContext}\n\nCAREER DEVELOPMENT DATA:\n${careerData}`;
      
      return await modelRouter.processQuery(
        query,
        CAREER_SYSTEM_PROMPT,
        contextData
      );
    } catch (error) {
      console.error('Error in career MCP:', error);
      
      // Fallback response
      return this.generateFallbackResponse(query, user, teamMember);
    }
  }
  
  /**
   * Check if query is requesting skill development information
   */
  private isSkillDevelopmentRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const skillKeywords = [
      'skill', 'training', 'learn', 'course', 'certification',
      'develop abilities', 'improve', 'competency'
    ];
    
    return skillKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Check if query is about career path
   */
  private isCareerPathRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const careerKeywords = [
      'career path', 'promotion', 'advance', 'next position',
      'future role', 'growth trajectory', 'career progression'
    ];
    
    return careerKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Check if query is about performance evaluation
   */
  private isPerformanceEvaluationRequest(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    const evaluationKeywords = [
      'performance', 'evaluation', 'assessment', 'review',
      'feedback', 'appraisal', 'how am i doing'
    ];
    
    return evaluationKeywords.some(keyword => lowerQuery.includes(keyword));
  }
  
  /**
   * Generate a skill development plan based on role and clearance
   */
  private async generateSkillDevelopmentPlan(teamMember: TeamMember | undefined): Promise<string> {
    if (!teamMember) {
      return 'I need more information about your current role to provide a skill development plan. Please update your team profile.';
    }
    
    // Get existing development plans
    const plans = await storage.getDevelopmentPlans(teamMember.id);
    
    // Get recommended skills based on role
    const role = teamMember.role || 'Analyst';
    const recommendedSkills = this.skillMatrix.get(role) || this.skillMatrix.get('Analyst') || [];
    
    let response = `SKILL DEVELOPMENT PLAN\n`;
    response += `Team Member: ${teamMember.name}\n`;
    response += `Current Role: ${role}\n\n`;
    
    // Current development plans
    response += `CURRENT DEVELOPMENT FOCUS:\n`;
    if (plans.length > 0) {
      plans.forEach(plan => {
        const status = plan.completedDate ? 'COMPLETED' : 'IN PROGRESS';
        response += `- ${plan.title} (${status}): ${plan.description}\n`;
      });
    } else {
      response += `- No active development plans. Consider establishing focus areas.\n`;
    }
    
    // Recommended skill development areas
    response += `\nRECOMMENDED SKILL DEVELOPMENT AREAS:\n`;
    recommendedSkills.forEach(skill => {
      response += `- ${skill}\n`;
    });
    
    // Learning resources
    response += `\nRECOMMENDED LEARNING RESOURCES:\n`;
    response += `- Internal training modules available via the secure learning portal\n`;
    response += `- Certification programs appropriate for your clearance level\n`;
    response += `- Mentorship opportunities with senior team members\n`;
    response += `- Tactical simulation exercises to build practical experience\n`;
    
    // Next steps
    response += `\nNEXT STEPS:\n`;
    response += `1. Review your Individual Development Plan (IDP)\n`;
    response += `2. Select priority skills to focus on for the next quarter\n`;
    response += `3. Schedule regular check-ins with your supervisor to track progress\n`;
    response += `4. Document completed training and acquired skills in your personnel file\n`;
    
    return response;
  }
  
  /**
   * Generate career path information
   */
  private generateCareerPathResponse(teamMember: TeamMember | undefined): string {
    if (!teamMember) {
      return 'I need more information about your current role to provide career path guidance. Please update your team profile.';
    }
    
    const role = teamMember.role || 'Analyst';
    const careerPath = this.careerPaths.get(role) || this.careerPaths.get('Analyst') || [];
    
    let response = `CAREER PROGRESSION PATH\n`;
    response += `Team Member: ${teamMember.name}\n`;
    response += `Current Role: ${role}\n\n`;
    
    response += `CAREER TRAJECTORY:\n`;
    if (careerPath.length > 0) {
      let currentRoleFound = false;
      careerPath.forEach((pathRole, index) => {
        if (pathRole === role) {
          response += `→ ${pathRole} (CURRENT POSITION)\n`;
          currentRoleFound = true;
        } else if (currentRoleFound) {
          response += `→ ${pathRole} (FUTURE OPPORTUNITY)\n`;
        } else {
          response += `→ ${pathRole} (PREVIOUS LEVEL)\n`;
        }
      });
    } else {
      response += `Career path data not available for your specific role.\n`;
    }
    
    // Advancement requirements
    response += `\nADVANCEMENT REQUIREMENTS:\n`;
    response += `- Successful completion of role-specific certification programs\n`;
    response += `- Demonstrated expertise in required skill areas\n`;
    response += `- Positive performance evaluations over consecutive assessment periods\n`;
    response += `- Required clearance level for target position\n`;
    response += `- Mission participation with measurable contributions\n`;
    
    // Timeframe
    response += `\nTYPICAL ADVANCEMENT TIMEFRAME:\n`;
    response += `- Junior to mid-level: 2-3 years with exceptional performance\n`;
    response += `- Mid-level to senior: 3-5 years with consistent excellence\n`;
    response += `- Senior to leadership: 4+ years with distinguished service\n`;
    
    // Development suggestions
    response += `\nDEVELOPMENT SUGGESTIONS:\n`;
    response += `1. Focus on mastering current role responsibilities\n`;
    response += `2. Seek mentorship from someone in your target position\n`;
    response += `3. Take on additional responsibilities that develop leadership skills\n`;
    response += `4. Request participation in cross-functional projects\n`;
    response += `5. Document achievements and contributions to mission success\n`;
    
    return response;
  }
  
  /**
   * Generate a performance evaluation
   */
  private async generatePerformanceEvaluation(teamMember: TeamMember | undefined): Promise<string> {
    if (!teamMember) {
      return 'I need more information about your current role to provide a performance evaluation. Please update your team profile.';
    }
    
    // Get development plans to assess progress
    const plans = await storage.getDevelopmentPlans(teamMember.id);
    const completedPlans = plans.filter(plan => plan.completedDate !== null);
    const activePlans = plans.filter(plan => plan.completedDate === null);
    
    // Calculate completion rate
    const completionRate = plans.length > 0 
      ? Math.round((completedPlans.length / plans.length) * 100) 
      : 0;
    
    let response = `PERFORMANCE ASSESSMENT\n`;
    response += `Team Member: ${teamMember.name}\n`;
    response += `Role: ${teamMember.role}\n`;
    response += `Assessment Date: ${new Date().toLocaleDateString()}\n\n`;
    
    // Development metrics
    response += `DEVELOPMENT METRICS:\n`;
    response += `- Development Plans Completed: ${completedPlans.length} of ${plans.length} (${completionRate}%)\n`;
    response += `- Active Development Initiatives: ${activePlans.length}\n`;
    
    // Areas of strength (placeholder - in a real system this would be data-driven)
    response += `\nAREAS OF STRENGTH:\n`;
    response += `- Consistent completion of assigned tasks\n`;
    response += `- Technical proficiency in core role requirements\n`;
    response += `- Adherence to security protocols\n`;
    
    // Growth opportunities (placeholder - in a real system this would be data-driven)
    response += `\nGROWTH OPPORTUNITIES:\n`;
    response += `- Advanced analytical techniques\n`;
    response += `- Cross-functional collaboration skills\n`;
    response += `- Leadership in specialized operational contexts\n`;
    
    // Recommendations
    response += `\nRECOMMENDATIONS:\n`;
    response += `1. Focus on completing current development plans\n`;
    response += `2. Consider additional training in identified growth areas\n`;
    response += `3. Seek opportunities to demonstrate skills in field operations\n`;
    response += `4. Document achievements for next formal review period\n`;
    
    return response;
  }
  
  /**
   * Get relevant career development context data
   */
  private async getCareerContext(teamMember: TeamMember | undefined): Promise<string> {
    if (!teamMember) {
      return 'No team member profile available.';
    }
    
    try {
      // Get development plans
      const plans = await storage.getDevelopmentPlans(teamMember.id);
      
      // Format plans data
      const activePlans = plans.filter(plan => !plan.completedDate).length;
      const completedPlans = plans.filter(plan => plan.completedDate).length;
      
      // Get recent plan details
      const recentPlans = plans.slice(0, 2).map(plan => {
        const status = plan.completedDate ? 'Completed' : 'In Progress';
        return `${plan.title} (${status})`;
      }).join('; ');
      
      return `Role: ${teamMember.role}, Active Development Plans: ${activePlans}, Completed Plans: ${completedPlans}. Recent focus areas: ${recentPlans || 'None specified'}`;
      
    } catch (error) {
      console.error('Error getting career context:', error);
      return 'Career development data unavailable';
    }
  }
  
  /**
   * Initialize the skill matrix for different roles
   */
  private initializeSkillMatrix(): void {
    this.skillMatrix.set('Administrator', [
      'Strategic Leadership',
      'Crisis Management',
      'Team Development',
      'Organizational Security',
      'International Relations',
      'Budget Management',
      'Policy Development'
    ]);
    
    this.skillMatrix.set('Field Operative', [
      'Covert Operations',
      'Tactical Decision Making',
      'Field Communications',
      'Asset Management',
      'Cultural Adaptation',
      'Risk Assessment',
      'Emergency Response'
    ]);
    
    this.skillMatrix.set('Analyst', [
      'Data Pattern Recognition',
      'Intelligence Synthesis',
      'Threat Assessment',
      'Encryption Technologies',
      'Source Verification',
      'Research Methodologies',
      'Predictive Analysis'
    ]);
    
    this.skillMatrix.set('Technical Specialist', [
      'Secure Systems Architecture',
      'Cryptographic Protocols',
      'Network Penetration Testing',
      'Digital Forensics',
      'Secure Communication Systems',
      'Advanced Authentication Methods',
      'Counter-Surveillance Technologies'
    ]);
    
    this.skillMatrix.set('Communications Officer', [
      'Secure Message Handling',
      'Crisis Communications',
      'Information Sanitization',
      'Multi-channel Coordination',
      'Operational Language Proficiency',
      'Code Systems',
      'Signal Intelligence'
    ]);
  }
  
  /**
   * Initialize career paths for different roles
   */
  private initializeCareerPaths(): void {
    this.careerPaths.set('Administrator', [
      'Team Lead',
      'Section Chief',
      'Division Director',
      'Deputy Director',
      'Director'
    ]);
    
    this.careerPaths.set('Field Operative', [
      'Junior Operative',
      'Field Operative',
      'Senior Operative',
      'Field Team Lead',
      'Operations Manager',
      'Field Director'
    ]);
    
    this.careerPaths.set('Analyst', [
      'Junior Analyst',
      'Analyst',
      'Senior Analyst',
      'Lead Analyst',
      'Analysis Director'
    ]);
    
    this.careerPaths.set('Technical Specialist', [
      'Technical Support',
      'Technical Specialist',
      'Senior Technical Specialist',
      'Technical Lead',
      'Chief Technical Officer'
    ]);
    
    this.careerPaths.set('Communications Officer', [
      'Communications Assistant',
      'Communications Officer',
      'Senior Communications Officer',
      'Communications Director'
    ]);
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
      return `Greetings, ${username}. I'm here to assist with your career development needs. How may I help you today?`;
    }
    
    // Skills development
    if (lowerQuery.includes('skill') || lowerQuery.includes('learn') || lowerQuery.includes('training')) {
      return `Career Development Analysis: Based on your current role, I recommend focusing on specialized skill enhancement in your core competency areas. The professional development portal contains resources tailored to your clearance level and career trajectory.`;
    }
    
    // Career advancement
    if (lowerQuery.includes('career') || lowerQuery.includes('promotion') || lowerQuery.includes('advance')) {
      return `Career Progression Assessment: Your current development path is aligned with organizational advancement opportunities. Focus on completing your active development plans and document all mission contributions to strengthen your progression case.`;
    }
    
    // Default response
    return `I understand your career development query. While I'm operating in local mode, I can confirm that all development resources are accessible through your secure portal. Your Individual Development Plan should be reviewed quarterly to ensure alignment with your career objectives.`;
  }
}

// Export a singleton instance
export const careerMCP = new CareerMCP();