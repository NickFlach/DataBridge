import React, { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
// Removed Select components as we no longer need context selection
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { Brain, Bot, Send, Sparkles, Zap, HelpCircle, Server, Award } from 'lucide-react';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';

type NigelContextType = 'operations' | 'career' | 'technical';

interface NigelMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  context?: NigelContextType;
}

const NigelAI: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // Track client-side detected context for UI highlighting
  const [detectedContext, setDetectedContext] = useState<NigelContextType>('operations');
  const [conversation, setConversation] = useState<NigelMessage[]>([
    {
      role: 'assistant',
      content: 'I am Nigel, your AI agent with automatic context detection. How may I assist you today?',
      timestamp: new Date(),
    },
  ]);
  
  const { user } = useAuth();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Simple client-side context detection for UI indicators
  useEffect(() => {
    if (!query.trim()) return;
    
    const lowerQuery = query.toLowerCase();
    
    // Operations keywords
    const operationsKeywords = [
      'mission', 'operation', 'field', 'deploy', 'status', 'intelligence',
      'security', 'clearance', 'threat', 'briefing', 'objective', 'situation',
      'report', 'assignment', 'team status', 'classified'
    ];
    
    // Career keywords
    const careerKeywords = [
      'career', 'development', 'promotion', 'skill', 'training', 'certification',
      'advancement', 'evaluation', 'performance', 'growth', 'mentor', 'learn',
      'improvement', 'feedback', 'assessment', 'career path'
    ];
    
    // Technical keywords
    const technicalKeywords = [
      'system', 'technical', 'network', 'error', 'configuration', 'protocol',
      'software', 'hardware', 'update', 'maintenance', 'security protocol',
      'encryption', 'decrypt', 'fix', 'repair', 'not working'
    ];
    
    // Count matches for each category
    let operationsScore = 0;
    let careerScore = 0;
    let technicalScore = 0;
    
    operationsKeywords.forEach(keyword => {
      if (lowerQuery.includes(keyword)) operationsScore++;
    });
    
    careerKeywords.forEach(keyword => {
      if (lowerQuery.includes(keyword)) careerScore++;
    });
    
    technicalKeywords.forEach(keyword => {
      if (lowerQuery.includes(keyword)) technicalScore++;
    });
    
    // Set the context with the highest score
    if (careerScore > operationsScore && careerScore > technicalScore) {
      setDetectedContext('career');
    } else if (technicalScore > operationsScore && technicalScore > careerScore) {
      setDetectedContext('technical');
    } else {
      setDetectedContext('operations');
    }
  }, [query]);
  
  // Auto scroll to bottom when conversation updates or loading state changes
  useEffect(() => {
    // Use a small timeout to ensure the DOM has updated
    const scrollTimer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
    
    return () => clearTimeout(scrollTimer);
  }, [conversation, isLoading]);
  
  const handleSendQuery = async () => {
    if (!query.trim()) return;
    
    // Add user message to conversation - context is now auto-detected on server
    const userMessage: NigelMessage = {
      role: 'user',
      content: query,
      timestamp: new Date(),
    };
    
    setConversation(prev => [...prev, userMessage]);
    setIsLoading(true);
    
    try {
      const response = await fetch('/api/nigel/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          // No longer need to send context - it's auto-detected
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to get response from Nigel');
      }
      
      // Add assistant response to conversation
      const assistantMessage: NigelMessage = {
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
        // Context is auto-detected and not returned currently
      };
      
      setConversation(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error querying Nigel:', error);
      toast({
        title: 'Connection Error',
        description: 'Unable to reach Nigel AI system. Please try again.',
        variant: 'destructive',
      });
      
      // Add error message
      const errorMessage: NigelMessage = {
        role: 'assistant',
        content: 'I apologize, but I am currently experiencing connection issues. Please try again shortly.',
        timestamp: new Date(),
      };
      
      setConversation(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setQuery('');
    }
  };
  
  const getContextIcon = (msgContext?: NigelContextType) => {
    switch (msgContext) {
      case 'operations':
        return <Server className="h-4 w-4 text-amber" />;
      case 'career':
        return <Award className="h-4 w-4 text-phosphor" />;
      case 'technical':
        return <Zap className="h-4 w-4 text-static" />;
      default:
        return <Brain className="h-4 w-4 text-phosphor" />;
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendQuery();
    }
  };
  
  const clearConversation = () => {
    setConversation([
      {
        role: 'assistant',
        content: 'I am Nigel, your AI agent with automatic context detection. How may I assist you today?',
        timestamp: new Date(),
      },
    ]);
  };
  
  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button 
            className="fixed bottom-5 right-5 z-50 rounded-full w-12 h-12 p-0 bg-phosphor text-black hover:bg-phosphor/90 shadow-lg"
            onClick={() => setIsOpen(true)}
          >
            <Bot className="h-6 w-6" />
          </Button>
        </DialogTrigger>
        
        <DialogContent className="sm:max-w-[500px] md:max-w-[600px] lg:max-w-[700px] bg-obsidian border-phosphor flex flex-col h-[80vh] max-h-[700px] overflow-hidden relative">
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center text-phosphor">
              <Bot className="mr-2 h-5 w-5" />
              <span>NIGEL AI AGENT</span>
              <Badge className="ml-2 bg-phosphor text-black text-xs">v2.0</Badge>
            </DialogTitle>
            <DialogDescription className="text-static-dark">
              Your autonomous agent with automatic context detection capabilities.
            </DialogDescription>
            <div className="flex gap-2 mt-2">
              <Badge 
                variant={detectedContext === 'operations' ? 'default' : 'outline'} 
                className={`flex items-center ${
                  detectedContext === 'operations' 
                    ? 'bg-amber/20 border border-amber text-amber' 
                    : 'bg-obsidian-dark border-amber text-amber'
                }`}
              >
                <Server className="h-3.5 w-3.5 mr-1" />
                Operations
              </Badge>
              <Badge 
                variant={detectedContext === 'career' ? 'default' : 'outline'} 
                className={`flex items-center ${
                  detectedContext === 'career' 
                    ? 'bg-phosphor/20 border border-phosphor text-phosphor' 
                    : 'bg-obsidian-dark border-phosphor text-phosphor'
                }`}
              >
                <Award className="h-3.5 w-3.5 mr-1" />
                Career
              </Badge>
              <Badge 
                variant={detectedContext === 'technical' ? 'default' : 'outline'} 
                className={`flex items-center ${
                  detectedContext === 'technical' 
                    ? 'bg-static/20 border border-static text-static' 
                    : 'bg-obsidian-dark border-static text-static'
                }`}
              >
                <Zap className="h-3.5 w-3.5 mr-1" />
                Technical
              </Badge>
              <div className="text-xs text-static-dark flex items-center ml-auto">
                {query.trim() ? 'Auto-detected context' : 'Context detection ready'}
              </div>
            </div>
          </DialogHeader>
          
          <div className="flex justify-end mb-2 shrink-0">
            <Button 
              variant="outline" 
              size="icon" 
              className="border-static-dark text-static-dark"
              onClick={clearConversation}
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Main conversation area with flex-grow to take available space */}
          <ScrollArea className="pr-4 flex-grow rounded-md border border-obsidian-light bg-obsidian-dark/80 overflow-y-auto min-h-[200px]">
            <div className="space-y-4 p-4">
              {conversation.map((message, index) => (
                <div 
                  key={index}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div 
                    className={`max-w-[80%] rounded-md p-3 ${
                      message.role === 'user' 
                        ? 'bg-phosphor/20 border border-phosphor/30 text-phosphor' 
                        : 'bg-obsidian border border-obsidian-light text-static'
                    }`}
                  >
                    {message.role === 'assistant' && (
                      <div className="flex items-center mb-1 text-xs font-mono">
                        <Sparkles className="h-3 w-3 mr-1 text-phosphor" />
                        <span className="text-phosphor">
                          NIGEL
                        </span>
                        {message.context && (
                          <div className="ml-2 flex items-center">
                            {getContextIcon(message.context)}
                            <span className="ml-1 text-static-dark">
                              {message.context.charAt(0).toUpperCase() + message.context.slice(1)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                    
                    <div className={`text-sm ${message.role === 'user' ? 'text-phosphor' : 'text-static'}`}>
                      {message.content}
                    </div>
                    
                    <div className="text-[10px] mt-1 text-static-dark text-right">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
          
          {/* Input area pinned to bottom */}
          <div className="flex items-start space-x-2 mt-4 shrink-0 sticky bottom-0 bg-obsidian p-2 border-t border-obsidian-light">
            <Textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Nigel something..."
              className="flex-1 bg-obsidian-dark/80 border-obsidian-light text-static min-h-[60px] resize-none"
            />
            <Button
              onClick={handleSendQuery}
              disabled={isLoading || !query.trim()}
              className="bg-phosphor text-black hover:bg-phosphor/90"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>
          
          <DialogFooter className="sm:justify-start shrink-0 mt-2">
            <div className="text-xs text-static-dark">
              {user?.role && (
                <span>Clearance: <span className="text-phosphor">{user.role}</span> • </span>
              )}
              <span>Using <span className="text-phosphor">OpenAI</span> API</span>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default NigelAI;