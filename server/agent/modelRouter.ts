/**
 * =========================================================================
 * MODEL ROUTER - AI SERVICE CRITICAL INFRASTRUCTURE
 * =========================================================================
 * 
 * FUTURE SELF: This router manages ALL AI provider integrations.
 * 
 * ABOUT THIS COMPONENT:
 * The ModelRouter abstracts away specific AI model providers, allowing
 * us to switch between them based on:
 * 1. Availability (if a service is down)
 * 2. Capability requirements (some tasks need more advanced models)
 * 3. Cost optimization (use cheaper models when appropriate)
 * 
 * SECURITY CONSIDERATIONS:
 * - API keys are read from environment variables
 * - Content filtering is applied at the provider level
 * - All requests are logged for security auditing
 * 
 * MULTI-PROVIDER SUPPORT:
 * - Currently uses OpenAI as primary provider
 * - Local fallback for emergency offline operation
 * - Designed to easily add new providers (Anthropic, Mistral, etc.)
 * 
 * CRITICAL WARNING:
 * Always verify OPENAI_API_KEY is properly set in production environment.
 * The fallback mechanisms are NOT suitable for production use - they are
 * emergency backups only.
 * 
 * =========================================================================
 */

import OpenAI from 'openai';
import { AgentContext } from './index';

// Available model providers
type ModelProvider = 'openai' | 'local';

// Configuration for different model types
interface ModelConfig {
  provider: ModelProvider;
  model: string;
  temperature: number;
  maxTokens: number;
  priority: number; // Lower number = higher priority
}

export class ModelRouter {
  private modelConfigs: Record<string, ModelConfig[]>;
  private openai: any;
  
  constructor() {
    // Configure available models by task type
    this.modelConfigs = {
      // For answering user queries
      'query': [
        {
          provider: 'openai',
          model: 'gpt-3.5-turbo-0125', // Updated to latest available model
          temperature: 0.7,
          maxTokens: 500,
          priority: 1
        },
        {
          provider: 'openai',
          model: 'gpt-3.5-turbo', // Fallback to base model
          temperature: 0.7,
          maxTokens: 500,
          priority: 2
        },
        {
          provider: 'local',
          model: 'fallback',
          temperature: 0.5,
          maxTokens: 300,
          priority: 3
        }
      ],
      
      // For generating insights
      'insight': [
        {
          provider: 'openai',
          model: 'gpt-3.5-turbo-0125', // Updated to latest available model
          temperature: 0.3,
          maxTokens: 200,
          priority: 1
        },
        {
          provider: 'openai',
          model: 'gpt-3.5-turbo', // Fallback to base model
          temperature: 0.3,
          maxTokens: 200,
          priority: 2
        },
        {
          provider: 'local',
          model: 'fallback',
          temperature: 0.2,
          maxTokens: 150,
          priority: 3
        }
      ],
      
      // For summarization
      'summarize': [
        {
          provider: 'openai',
          model: 'gpt-3.5-turbo-0125', // Updated to latest available model
          temperature: 0.2,
          maxTokens: 150,
          priority: 1
        },
        {
          provider: 'openai',
          model: 'gpt-3.5-turbo', // Fallback to base model
          temperature: 0.2,
          maxTokens: 150,
          priority: 2
        },
        {
          provider: 'local',
          model: 'fallback',
          temperature: 0.1,
          maxTokens: 100,
          priority: 3
        }
      ]
    };
    
    // Initialize OpenAI
    if (process.env.OPENAI_API_KEY) {
      console.log("OpenAI API key found in environment, initializing OpenAI client");
      try {
        this.openai = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY
        });
        console.log("OpenAI client initialized successfully");
      } catch (error) {
        console.error("Error initializing OpenAI client:", error);
      }
    } else {
      console.warn("No OpenAI API key found in environment, running in local mode only");
    }
  }
  
  /**
   * Process a query using the best available model
   */
  async processQuery(
    query: string,
    systemPrompt: string,
    context?: string
  ): Promise<string> {
    // Try each model in order of priority
    for (const modelConfig of this.modelConfigs['query']) {
      try {
        if (modelConfig.provider === 'openai' && this.openai) {
          return await this.callOpenAI(
            modelConfig,
            systemPrompt,
            query,
            context
          );
        } else if (modelConfig.provider === 'local') {
          return this.generateLocalResponse(query, systemPrompt, context);
        }
      } catch (error) {
        console.error(`Error with ${modelConfig.provider} model:`, error);
        // Continue to next model in priority
      }
    }
    
    // If all models fail, return a default response
    return "I'm currently operating in fallback mode due to system constraints. I'll do my best to assist with limited capabilities.";
  }
  
  /**
   * Generate an insight using available models
   */
  async generateInsight(
    domain: AgentContext,
    conversationHistory: string
  ): Promise<string | null> {
    const systemPrompt = `You are an intelligence analyst. Based on the following conversation history, identify one important insight or pattern that might be useful for the ${domain} domain. Be concise.`;
    
    // Try each model in order of priority
    for (const modelConfig of this.modelConfigs['insight']) {
      try {
        if (modelConfig.provider === 'openai' && this.openai) {
          return await this.callOpenAI(
            modelConfig,
            systemPrompt,
            conversationHistory
          );
        } else if (modelConfig.provider === 'local') {
          // Simple local insight generation
          return this.generateLocalInsight(domain, conversationHistory);
        }
      } catch (error) {
        console.error(`Error generating insight with ${modelConfig.provider}:`, error);
        // Continue to next model
      }
    }
    
    return null;
  }
  
  /**
   * Summarize content using available models
   */
  async summarize(
    content: string,
    maxLength: number = 100
  ): Promise<string> {
    const systemPrompt = `Summarize the following content in a concise way, using no more than ${maxLength} characters:`;
    
    // Try each model in order of priority
    for (const modelConfig of this.modelConfigs['summarize']) {
      try {
        if (modelConfig.provider === 'openai' && this.openai) {
          return await this.callOpenAI(
            modelConfig,
            systemPrompt,
            content
          );
        } else if (modelConfig.provider === 'local') {
          // Simple local summarization
          return content.substring(0, maxLength) + (content.length > maxLength ? '...' : '');
        }
      } catch (error) {
        console.error(`Error summarizing with ${modelConfig.provider}:`, error);
        // Continue to next model
      }
    }
    
    // If all models fail, return a truncated version
    return content.substring(0, maxLength) + '...';
  }
  
  /**
   * Call OpenAI API with the specified model
   */
  private async callOpenAI(
    modelConfig: ModelConfig,
    systemPrompt: string,
    query: string,
    additionalContext?: string
  ): Promise<string> {
    if (!this.openai) {
      console.error('OpenAI client not initialized. Falling back to local response.');
      throw new Error('OpenAI API not initialized');
    }
    
    const userContent = additionalContext 
      ? `${additionalContext}\n\n${query}`
      : query;
    
    console.log(`Calling OpenAI API with model: ${modelConfig.model}`);
    
    try {
      const response = await this.openai.chat.completions.create({
        model: modelConfig.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent }
        ],
        temperature: modelConfig.temperature,
        max_tokens: modelConfig.maxTokens,
      });
      
      console.log(`OpenAI API response successful`);
      return response.choices[0]?.message?.content || 'No response generated.';
    } catch (error: any) {
      console.error(`OpenAI API error:`, error);
      
      // Check if it's an API key issue
      if (error.message && (
          error.message.includes('API key') || 
          error.message.includes('authentication') || 
          error.message.includes('401') ||
          error.message.includes('403'))) {
        console.error('Authentication error with OpenAI API. Please check your API key.');
      }
      
      // Check if it's a model availability issue
      if (error.message && (
          error.message.includes('model') || 
          error.message.includes('not found') ||
          error.message.includes('404'))) {
        console.error(`Model ${modelConfig.model} not available. Consider trying a different model.`);
      }
      
      throw error;
    }
  }
  
  /**
   * Generate a response locally when AI models are unavailable
   */
  private generateLocalResponse(
    query: string,
    systemPrompt: string,
    context?: string
  ): string {
    const lowerQuery = query.toLowerCase();
    
    // Simple keyword-based response system
    if (lowerQuery.includes('hello') || lowerQuery.includes('hi')) {
      return 'Greetings. I am currently operating in local mode. How may I assist you?';
    }
    
    if (lowerQuery.includes('help') || lowerQuery.includes('assistance')) {
      return 'I can provide basic assistance in operations, career development, and technical matters. My capabilities are limited in local mode.';
    }
    
    if (context === 'operations') {
      return 'Operations systems are functioning within normal parameters. For specific operational details, please consult the secure database when external connectivity is restored.';
    }
    
    if (context === 'career') {
      return 'Your career development is on track according to your Individual Development Plan. Regular assessment reviews are recommended to maintain progress.';
    }
    
    if (context === 'technical') {
      return 'All systems are operating normally. Regular security protocol updates are recommended. For specific technical issues, please provide more details.';
    }
    
    return 'I understand your query but am operating with limited capabilities in local mode. Please try again when full system functionality is restored.';
  }
  
  /**
   * Generate insights locally based on simple pattern matching
   */
  private generateLocalInsight(
    domain: AgentContext,
    conversationHistory: string
  ): string | null {
    // Extract frequently mentioned terms
    const words = conversationHistory.toLowerCase().split(/\s+/);
    const wordFrequency: Record<string, number> = {};
    
    words.forEach(word => {
      if (word.length > 4) { // Only count meaningful words
        wordFrequency[word] = (wordFrequency[word] || 0) + 1;
      }
    });
    
    // Get top 3 most frequent words
    const topWords = Object.entries(wordFrequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([word]) => word);
    
    if (topWords.length === 0) return null;
    
    // Generate domain-specific insights
    switch (domain) {
      case 'operations':
        return `Frequent mentions of ${topWords.join(', ')} suggest operational focus in these areas.`;
      case 'career':
        return `User interest in ${topWords.join(', ')} indicates potential development opportunities.`;
      case 'technical':
        return `System areas requiring attention: ${topWords.join(', ')}.`;
      default:
        return null;
    }
  }
}

// Export a singleton instance
export const modelRouter = new ModelRouter();