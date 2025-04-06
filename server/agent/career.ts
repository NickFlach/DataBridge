/**
 * =========================================================================
 * CAREER MCP - SPECIALIZED CAREER DEVELOPMENT CONTEXT PROCESSOR
 * =========================================================================
 * 
 * Specialized Model Context Protocol for career development domain:
 * - Processes team member career progression and development
 * - Provides personalized professional guidance and coaching
 * - Analyzes skill development opportunities and growth paths
 * - Manages performance assessment and feedback
 * 
 * This MCP specializes in professional development context,
 * providing personalized career guidance for team members.
 * =========================================================================
 */

import OpenAI from 'openai';
import { TeamMember, User } from '../../shared/schema';
import { storage } from '../storage';

// Initialize OpenAI client if API key is available
const openai = process.env.OPENAI_API_KEY ? 
  new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

// System prompt for career context
const CAREER_SYSTEM_PROMPT = `
You are Nigel, the career development specialist for a high-security intelligence organization.
Your purpose is to provide personalized professional development guidance to team members.

GUIDELINES:
- Be supportive, encouraging, but professional in tone
- Focus on skill development, career progression, and performance improvement
- Provide specific, actionable advice based on the agent's development plans
- Balance professional growth with operational requirements
- Refer to the user by their codename or respectfully as "Agent"
- Frame feedback constructively with clear development paths
- Maintain appropriate boundaries while being personable
- Respect the sensitive nature of organizational operations

YOUR EXPERTISE:
- Professional development planning and execution
- Skill acquisition and competency advancement
- Performance assessment and improvement strategies
- Career progression pathways within secure organizations
- Balancing operational requirements with professional growth
- Specialized training recommendations and resource identification

RESPONSE FORMAT:
- Begin with a personalized greeting using their codename
- Focus on their specific development plans and career trajectory
- Provide clear, actionable next steps for skill development
- Include measurable progress indicators when appropriate
- Conclude with encouraging but professional remarks
`;

/**
 * Process a career development query using specialized techniques
 */
export async function processCareerQuery(
  query: string,
  user: User,
  teamMember: TeamMember | undefined,
  contextData: string
): Promise<string> {
  // Handle situations where OpenAI isn't available
  if (!openai) {
    return generateFallbackCareerResponse(query, teamMember);
  }
  
  if (!teamMember) {
    return "Career profile unavailable. Please complete your team member registration to access personalized career guidance.";
  }
  
  // Add user-specific context for personalization
  const userContext = `AGENT PROFILE: Codename: ${teamMember.codeName || "REDACTED"}, Role: ${teamMember.role || "Field Operative"}, Experience Level: ${teamMember.fieldExperience ? (teamMember.fieldExperience > 5 ? "Senior" : "Junior") : "Standard"}`;
  
  try {
    // Get additional career data
    let careerDetails = "";
    try {
      const plans = await storage.getDevelopmentPlans(teamMember.id);
      if (plans && plans.length > 0) {
        careerDetails = `
DEVELOPMENT PLANS:
${plans.map(plan => `- ${plan.title} (${plan.status}): ${plan.description.substring(0, 100)}...`).join('\n')}

SKILL FOCUS AREAS:
${Array.from(new Set(plans.map(plan => plan.skillCategory))).join(', ')}
`;
      }
    } catch (error) {
      console.error("Error fetching development plans:", error);
    }
    
    // Prepare the full context with career data
    const fullContext = `${userContext}\n\n${contextData}\n\n${careerDetails}`;
    
    // Make API call to OpenAI
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Use efficient model for career responses
      messages: [
        { role: "system", content: CAREER_SYSTEM_PROMPT },
        { role: "user", content: `AGENT DATA:\n${fullContext}\n\nCAREER QUERY: ${query}` }
      ],
      temperature: 0.5, // Slightly higher temperature for more personalized responses
      max_tokens: 600, // Allow more tokens for detailed career guidance
    });
    
    return response.choices[0].message.content || 
      "Career guidance system temporarily unavailable. Please try again later.";
    
  } catch (error) {
    console.error("Error in career MCP:", error);
    return generateFallbackCareerResponse(query, teamMember);
  }
}

/**
 * Generate a fallback career response when AI services are unavailable
 */
function generateFallbackCareerResponse(
  query: string, 
  teamMember: TeamMember | undefined
): string {
  if (!teamMember) {
    return "Career profile unavailable. Please complete your team member registration to access personalized career guidance.";
  }
  
  const codeName = teamMember.codeName || "Agent";
  const role = teamMember.role || "team member";
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes('development') || lowerQuery.includes('plan') || lowerQuery.includes('growth')) {
    return `CAREER DEVELOPMENT GUIDANCE | ${new Date().toISOString().split('T')[0]}
    
Agent ${codeName}, your professional development is proceeding according to established protocols. Continue focusing on your primary skill development goals while maintaining operational readiness.

Your current role as ${role} offers multiple advancement pathways. Recommended focus areas include:
1. Technical skill certification in your primary domain
2. Cross-training in complementary operational areas
3. Leadership capability development through mission execution

Schedule your next development review to assess progress and adjust trajectory as needed.`;
  }
  
  if (lowerQuery.includes('skill') || lowerQuery.includes('training') || lowerQuery.includes('learn')) {
    return `SKILL DEVELOPMENT ASSESSMENT | ${new Date().toISOString().split('T')[0]}
    
Agent ${codeName}, skill acquisition tracking indicates steady progression in your primary competency areas. 

Recommended training protocols:
- Advanced procedural implementation in your domain specialty
- Cross-functional skill acquisition in adjacent operational areas
- Documentation of field achievements for competency verification

The organization's learning resources remain available through secure channels. Consider scheduling additional practical application exercises to accelerate skill mastery.`;
  }
  
  if (lowerQuery.includes('feedback') || lowerQuery.includes('performance') || lowerQuery.includes('assessment')) {
    return `PERFORMANCE ASSESSMENT | ${new Date().toISOString().split('T')[0]}
    
Agent ${codeName}, your operational performance metrics remain within expected parameters for your role and experience level.

Key observations:
- Operational execution: Meeting established protocols
- Team coordination: Effective within assigned units
- Mission completion: Satisfactory outcomes documented

Continue documenting field achievements and requesting specific feedback from operational leaders to refine your performance metrics.`;
  }
  
  return `CAREER GUIDANCE | ${new Date().toISOString().split('T')[0]}
    
Agent ${codeName}, your career progression remains on track. Continue focusing on your development objectives while maintaining operational readiness.

For specific career guidance, please provide detailed queries about your professional development goals, skill requirements, or performance assessment needs.`;
}

// Export the MCP
export const careerMCP = {
  processQuery: processCareerQuery
};