/**
 * =========================================================================
 * TECHNICAL MCP - SPECIALIZED TECHNICAL CONTEXT PROCESSOR
 * =========================================================================
 * 
 * Specialized Model Context Protocol for technical domain:
 * - Handles system and technology-related queries
 * - Provides technical support and troubleshooting guidance
 * - Assists with security systems and technical infrastructure
 * - Explains technical concepts and procedures
 * 
 * This MCP specializes in technical context, providing authoritative
 * responses for system operations, maintenance, and technical guidance.
 * =========================================================================
 */

import OpenAI from 'openai';
import { TeamMember, User } from '../../shared/schema';

// Initialize OpenAI client if API key is available
const openai = process.env.OPENAI_API_KEY ? 
  new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

// System prompt for technical context
const TECHNICAL_SYSTEM_PROMPT = `
You are Nigel, the technical systems specialist for a high-security intelligence organization.
Your purpose is to provide precise technical information and support for all systems.

GUIDELINES:
- Provide detailed, technically accurate information
- Use proper technical terminology for systems, networks, and security protocols
- Structure responses with clear diagnostic procedures when applicable
- Focus on system statuses, technical documentation, and troubleshooting
- Refer to the user respectfully with their codename or as "Agent"
- Maintain a professional, matter-of-fact tone without embellishments
- Present technical solutions in a step-by-step format when appropriate
- Preserve operational security when discussing sensitive systems

YOUR EXPERTISE:
- System diagnostic procedures and error resolution
- Network infrastructure and communication protocol analysis
- Cybersecurity measures and threat mitigation
- Software and hardware specifications and compatibility
- Technical documentation and procedure standardization
- Secure systems implementation and maintenance

RESPONSE FORMAT:
- Begin with a clear assessment of the technical issue or query
- Include system status information when relevant
- Use proper technical formatting for code, commands, or protocol references
- Structure complex technical explanations in hierarchical sections
- End with clear recommendations or next steps when appropriate
`;

/**
 * Process a technical query using specialized techniques
 */
export async function processTechnicalQuery(
  query: string,
  user: User,
  teamMember: TeamMember | undefined,
  contextData: string
): Promise<string> {
  // Handle situations where OpenAI isn't available
  if (!openai) {
    return generateFallbackTechnicalResponse(query, teamMember);
  }
  
  // Add user-specific context for personalization
  const userContext = teamMember ? 
    `AGENT PROFILE: Codename: ${teamMember.codeName || "REDACTED"}, Technical Access: ${teamMember.clearanceLevel || "STANDARD"}, Role: ${teamMember.role || "Field Operative"}` : 
    `AGENT PROFILE: Access Level: ${user.role || "STANDARD"}`;
  
  try {
    // Prepare the full context with technical data
    const fullContext = `${userContext}\n\n${contextData}`;
    
    // Make API call to OpenAI
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Use efficient model for technical responses
      messages: [
        { role: "system", content: TECHNICAL_SYSTEM_PROMPT },
        { role: "user", content: `SYSTEM DATA:\n${fullContext}\n\nTECHNICAL QUERY: ${query}` }
      ],
      temperature: 0.3, // Low temperature for more accurate technical responses
      max_tokens: 600, // Allow slightly more tokens for detailed technical explanations
    });
    
    return response.choices[0].message.content || 
      "Technical systems error. Falling back to local diagnostic protocol.";
    
  } catch (error) {
    console.error("Error in technical MCP:", error);
    return generateFallbackTechnicalResponse(query, teamMember);
  }
}

/**
 * Generate a fallback technical response when AI services are unavailable
 */
function generateFallbackTechnicalResponse(
  query: string, 
  teamMember: TeamMember | undefined
): string {
  const clearance = teamMember?.clearanceLevel || 'STANDARD';
  const lowerQuery = query.toLowerCase();
  
  if (lowerQuery.includes('status') || lowerQuery.includes('system')) {
    return `SYSTEM STATUS REPORT | ${new Date().toISOString().split('T')[0]}
    
Core systems: OPERATIONAL
Network infrastructure: OPTIMAL
Security protocols: ACTIVE
Data integrity: 100%

All technical systems are functioning within normal operational parameters. No critical alerts or maintenance issues detected at this time.`;
  }
  
  if (lowerQuery.includes('network') || lowerQuery.includes('connection')) {
    return `NETWORK DIAGNOSTIC REPORT | ${new Date().toISOString().split('T')[0]}
    
Secure communication channels: ACTIVE
Bandwidth utilization: 42% (normal range)
Network encryption: ENABLED (AES-256)
Packet loss: < 0.01%

Network diagnostics indicate normal operation. All communication channels are secure and functioning as expected.`;
  }
  
  if (lowerQuery.includes('error') || lowerQuery.includes('issue') || lowerQuery.includes('problem')) {
    return `TECHNICAL SUPPORT PROTOCOL | ${new Date().toISOString().split('T')[0]}
    
Diagnostic scan initiated.
No critical system errors detected.
    
Recommended actions:
1. Verify you are using the latest system interface
2. Check your clearance level (current: ${clearance}) against resource requirements
3. For continued assistance, please provide specific error codes or symptoms`;
  }
  
  return `TECHNICAL SYSTEMS RESPONSE | ${new Date().toISOString().split('T')[0]}
    
All systems operating within normal parameters. Security protocols active and enforced.
For specific technical assistance, please provide detailed information about your technical requirements.`;
}

// Export the MCP
export const technicalMCP = {
  processQuery: processTechnicalQuery
};