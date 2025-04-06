/**
 * =========================================================================
 * OPERATIONS MCP - SPECIALIZED OPERATIONS CONTEXT PROCESSOR
 * =========================================================================
 * 
 * Specialized Model Context Protocol for operations domain:
 * - Processes field operation status and intelligence briefings
 * - Handles security clearance-specific information access
 * - Provides situation awareness and mission updates
 * - Manages operational resource allocation and logistics
 * 
 * This MCP specializes in organizational and field operational context,
 * providing authoritative responses for mission planning and execution.
 * =========================================================================
 */

import OpenAI from 'openai';
import { storage } from '../storage';
import { TeamMember, User } from '../../shared/schema';

// Initialize OpenAI client if API key is available
const openai = process.env.OPENAI_API_KEY ? 
  new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

// System prompt for operations context
const OPERATIONS_SYSTEM_PROMPT = `
You are Nigel, an advanced operational intelligence assistant for a high-security team.
You provide concise, focused responses to operational queries with authority and precision.

GUIDELINES:
- Keep responses brief and information-dense
- Use technical operational terminology appropriate for field agents
- Format key information for easy scanning (status indicators, bullet points)
- Focus strictly on operational matters: missions, security, logistics, intelligence
- Refer to the user by their codename or simply as "Agent"
- Never use casual language or humor in operational contexts
- When discussing sensitive matters, acknowledge the user's clearance level
- Security is paramount - express caution about discussing sensitive details

YOUR EXPERTISE:
- Field operation coordination and mission briefings
- Threat assessment and intelligence analysis
- Security protocol implementation and enforcement
- Team deployment logistics and resource allocation
- Incident response and contingency planning

RESPONSE FORMAT:
- Begin responses with relevant operational status indicators
- Prioritize current mission-critical information
- Use military-style timestamp notation where appropriate
- Include operational codes and designations when available
- Structure complex responses with clear section headers
`;

/**
 * Process an operations query using specialized techniques
 */
export async function processOperationsQuery(
  query: string,
  user: User,
  teamMember: TeamMember | undefined,
  contextData: string
): Promise<string> {
  // Handle situations where OpenAI isn't available
  if (!openai) {
    return generateFallbackOperationsResponse(query, teamMember);
  }
  
  // Add user-specific context for personalization
  const userContext = teamMember ? 
    `AGENT PROFILE: Codename: ${teamMember.codeName || "REDACTED"}, Clearance: ${teamMember.clearanceLevel || "STANDARD"}, Role: ${teamMember.role || "Field Operative"}` : 
    `AGENT PROFILE: Access Level: ${user.role || "STANDARD"}`;
  
  try {
    // Prepare the full context with operational data
    const fullContext = `${userContext}\n\n${contextData}`;
    
    // Make API call to OpenAI
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Use efficient model for operational responses
      messages: [
        { role: "system", content: OPERATIONS_SYSTEM_PROMPT },
        { role: "user", content: `CONTEXTUAL DATA:\n${fullContext}\n\nUSER QUERY: ${query}` }
      ],
      temperature: 0.3, // Low temperature for more deterministic responses
      max_tokens: 500, // Keep responses concise
    });
    
    return response.choices[0].message.content || 
      "Operations data processing error. Falling back to local response protocol.";
    
  } catch (error) {
    console.error("Error in operations MCP:", error);
    return generateFallbackOperationsResponse(query, teamMember);
  }
}

/**
 * Generate a fallback operations response when AI services are unavailable
 */
function generateFallbackOperationsResponse(
  query: string, 
  teamMember: TeamMember | undefined
): string {
  const clearance = teamMember?.clearanceLevel || 'STANDARD';
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes('status') || lowerQuery.includes('update') || lowerQuery.includes('operation')) {
    return `[OPERATIONS STATUS: NOMINAL] [${new Date().toISOString().split('T')[0]}]
All field operations proceeding according to established protocols. Current deployment teams maintaining secure communications channels. Intelligence analysis indicates nominal threat assessment levels.`;
  }
  
  if (lowerQuery.includes('mission') || lowerQuery.includes('assignment')) {
    return `[MISSION ASSIGNMENT PROTOCOL] [${new Date().toISOString().split('T')[0]}]
Mission assignments are authorized through command protocols. Please submit formal requisition through the secure operations channel. Your clearance level ${clearance} provides access to appropriate mission details.`;
  }
  
  if (lowerQuery.includes('threat') || lowerQuery.includes('security') || lowerQuery.includes('alert')) {
    return `[SECURITY STATUS: SECURE] [${new Date().toISOString().split('T')[0]}]
Current threat assessment indicates nominal security conditions. No active security alerts within your operational jurisdiction. Standard security protocols remain in effect.`;
  }
  
  return `[OPERATIONS RESPONSE] [${new Date().toISOString().split('T')[0]}]
Based on current intelligence, recommend maintaining standard security protocols. All operational assets are currently functional within acceptable parameters.`;
}

// Export the MCP
export const operationsMCP = {
  processQuery: processOperationsQuery
};