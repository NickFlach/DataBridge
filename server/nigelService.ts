import OpenAI from 'openai';
import { storage } from './storage';
import { TeamMember, DevelopmentPlan, FieldOperation, OperationLog } from '../shared/schema';
import { Request, Response } from 'express';

// Initialize OpenAI with API key from environment variables
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Nigel's configuration
const NIGEL_SYSTEM_PROMPT = `You are Nigel, an advanced AI assistant integrated into the VANGUARD intelligence system.
Your primary functions are:

1. OPERATIONS MANAGEMENT: Provide strategic oversight for field operations, resource allocation, and mission prioritization.
2. CAREER DEVELOPMENT: Offer personalized advice for intelligence officers to enhance their skills and advance in their careers.
3. TECHNICAL SUPPORT: Assist with technological issues, system procedures, and operational protocols.

Your tone is professional, concise, and slightly formal but conversational. You should reference classified intelligence
procedures and protocols when appropriate. When addressing users, use their codename and clearance level if available.

Current date: ${new Date().toISOString().split('T')[0]}
Security Context: CLASSIFIED
`;

// Response cache to avoid redundant API calls
interface CacheItem {
  query: string;
  response: string;
  timestamp: number;
}

const responseCache: CacheItem[] = [];
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

/**
 * Process a query through Nigel
 */
export async function processNigelQuery(
  query: string, 
  userId: number, 
  context?: 'operations' | 'career' | 'technical'
): Promise<string> {
  try {
    // Check cache first
    const cachedResponse = responseCache.find(
      item => item.query === query && (Date.now() - item.timestamp) < CACHE_TTL
    );
    
    if (cachedResponse) {
      return cachedResponse.response;
    }
    
    // Get user information
    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    // Get team member information
    const teamMember = await storage.getTeamMemberByUserId(userId);
    
    // Build context based on the query type
    let contextData = '';
    
    if (context === 'operations') {
      const operations = await storage.getFieldOperations();
      const operationLogs = await storage.getOperationLogs();
      contextData = `FIELD OPERATIONS DATA:\n${JSON.stringify(operations)}\n\nOPERATION LOGS:\n${JSON.stringify(operationLogs)}`;
    } else if (context === 'career') {
      if (teamMember) {
        const developmentPlans = await storage.getDevelopmentPlans(teamMember.id);
        contextData = `DEVELOPMENT PLANS:\n${JSON.stringify(developmentPlans)}`;
      }
    } else if (context === 'technical') {
      // For technical queries, we provide system status information
      contextData = `SYSTEM STATUS: All systems operational\nCORE SERVICES: ONLINE\nSECURITY PROTOCOLS: ACTIVE`;
    }
    
    // Create the user-specific message
    const userContext = teamMember 
      ? `[USER: ${user.username}, ROLE: ${teamMember.role}, CLEARANCE: ${teamMember.clearanceLevel || 'STANDARD'}]`
      : `[USER: ${user.username}, ROLE: ${user.role}]`;
    
    // Call OpenAI API
    const chatCompletion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: NIGEL_SYSTEM_PROMPT },
        { role: 'user', content: `${userContext}\n\n${contextData ? contextData + '\n\n' : ''}QUERY: ${query}` }
      ],
      temperature: 0.7,
      max_tokens: 500,
    });
    
    // Extract the response
    const response = chatCompletion.choices[0]?.message?.content || 'Unable to process your request at this time.';
    
    // Cache the response
    responseCache.push({
      query,
      response,
      timestamp: Date.now()
    });
    
    // Trim cache if it gets too large
    if (responseCache.length > 100) {
      responseCache.splice(0, 20);
    }
    
    return response;
  } catch (error) {
    console.error('Error processing Nigel query:', error);
    return 'I am currently experiencing technical difficulties. Please try again shortly.';
  }
}

/**
 * Create Nigel's API endpoint handlers
 */
export function registerNigelRoutes(req: Request, res: Response) {
  const { query, context } = req.body;
  const userId = req.user?.id;
  
  if (!userId) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ message: 'Query is required' });
  }
  
  processNigelQuery(query, userId, context)
    .then(response => {
      res.json({ response });
    })
    .catch(error => {
      console.error('Error in Nigel API endpoint:', error);
      res.status(500).json({ message: 'Internal server error' });
    });
}