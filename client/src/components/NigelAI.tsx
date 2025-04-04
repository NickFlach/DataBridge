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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
  const [context, setContext] = useState<NigelContextType>('operations');
  const [conversation, setConversation] = useState<NigelMessage[]>([
    {
      role: 'assistant',
      content: 'I am Nigel, your operational AI assistant. How may I assist you today?',
      timestamp: new Date(),
    },
  ]);
  
  const { user } = useAuth();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Auto scroll to bottom when conversation updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);
  
  const handleSendQuery = async () => {
    if (!query.trim()) return;
    
    // Add user message to conversation
    const userMessage: NigelMessage = {
      role: 'user',
      content: query,
      timestamp: new Date(),
      context,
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
          context,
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
        context,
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
        content: 'I am Nigel, your operational AI assistant. How may I assist you today?',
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
        
        <DialogContent className="sm:max-w-[500px] md:max-w-[600px] bg-obsidian border-phosphor">
          <DialogHeader>
            <DialogTitle className="flex items-center text-phosphor">
              <Bot className="mr-2 h-5 w-5" />
              <span>NIGEL AI ASSISTANT</span>
              <Badge className="ml-2 bg-phosphor text-black text-xs">v1.0</Badge>
            </DialogTitle>
            <DialogDescription className="text-static-dark">
              Your personal operations manager, career development coach, and technical guru.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex gap-2 mb-4">
            <Select value={context} onValueChange={(value: NigelContextType) => setContext(value)}>
              <SelectTrigger className="bg-obsidian-dark border-obsidian-light text-static">
                <SelectValue placeholder="Select Context" />
              </SelectTrigger>
              <SelectContent className="bg-obsidian border-obsidian-light">
                <SelectItem value="operations" className="text-amber">
                  <div className="flex items-center">
                    <Server className="mr-2 h-4 w-4" />
                    Operations Management
                  </div>
                </SelectItem>
                <SelectItem value="career" className="text-phosphor">
                  <div className="flex items-center">
                    <Award className="mr-2 h-4 w-4" />
                    Career Development
                  </div>
                </SelectItem>
                <SelectItem value="technical" className="text-static">
                  <div className="flex items-center">
                    <Zap className="mr-2 h-4 w-4" />
                    Technical Support
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            
            <Button 
              variant="outline" 
              size="icon" 
              className="border-static-dark text-static-dark"
              onClick={clearConversation}
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
          </div>
          
          <ScrollArea className="pr-4 h-[300px] rounded-md border border-obsidian-light bg-obsidian-dark/80">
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
          
          <div className="flex items-start space-x-2 mt-4">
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
          
          <DialogFooter className="sm:justify-start">
            <div className="text-xs text-static-dark">
              {user?.username && (
                <span>Logged in as: <span className="text-phosphor">{user.username}</span> • </span>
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