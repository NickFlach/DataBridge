import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { 
  Terminal, 
  Send, 
  AlertCircle, 
  Shield, 
  User, 
  Cpu,
  X,
  Maximize2,
  Minimize2,
  ChevronUp,
  ChevronDown,
  Command
} from 'lucide-react';
import { motion } from 'framer-motion';
import VoynichGlyph from './VoynichGlyph';

// Message types for Command Line
interface CommandMessage {
  id: string;
  content: string;
  sender: 'user' | 'agent';
  timestamp: Date;
  context?: 'operations' | 'career' | 'technical';
  isProcessing?: boolean;
}

// Current agent context
type AgentContext = 'operations' | 'career' | 'technical';

const AgentCommandLine: React.FC = () => {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [activeContext, setActiveContext] = useState<AgentContext>('operations');
  const [messages, setMessages] = useState<CommandMessage[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (messagesEndRef.current && !minimized) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, minimized]);

  // Focus input when expanded
  useEffect(() => {
    if (expanded && !minimized && inputRef.current) {
      inputRef.current.focus();
    }
  }, [expanded, minimized]);

  // Add initial welcome message
  useEffect(() => {
    if (messages.length === 0 && user) {
      setMessages([
        {
          id: 'welcome',
          content: `Welcome, ${user.username}. I am Nigel, your intelligence operations agent. I have full access to all systems and can assist with operations, career development, and technical support. Type a command or query to begin.`,
          sender: 'agent',
          timestamp: new Date(),
          context: 'operations'
        }
      ]);
    }
  }, [user, messages]);

  // Generate ID for messages
  const generateId = () => {
    return Date.now().toString() + Math.random().toString(36).substring(2, 9);
  };

  // Handle command submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!input.trim() || isSubmitting) return;
    
    const userMessage: CommandMessage = {
      id: generateId(),
      content: input.trim(),
      sender: 'user',
      timestamp: new Date()
    };
    
    const processingMessage: CommandMessage = {
      id: generateId(),
      content: 'PROCESSING',
      sender: 'agent',
      timestamp: new Date(),
      context: activeContext,
      isProcessing: true
    };
    
    setMessages(prev => [...prev, userMessage, processingMessage]);
    setInput('');
    setIsSubmitting(true);
    
    try {
      const response = await fetch('/api/nigel/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: input.trim()
          // Context parameter removed as it's auto-detected on the server
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to communicate with agent');
      }
      
      const data = await response.json();
      
      // Replace the processing message with the actual response
      setMessages(prev => prev.map(msg => 
        msg.id === processingMessage.id 
          ? {
              ...msg,
              content: data.response,
              isProcessing: false
            }
          : msg
      ));
    } catch (error) {
      console.error('Error communicating with agent:', error);
      
      // Replace the processing message with an error
      setMessages(prev => prev.map(msg => 
        msg.id === processingMessage.id 
          ? {
              ...msg,
              content: 'I encountered an error processing your request. Please try again.',
              isProcessing: false
            }
          : msg
      ));
      
      toast({
        title: 'Communication Error',
        description: 'Failed to communicate with Nigel. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Change agent context (UI only - the server will auto-detect context from query content)
  const handleContextChange = (context: AgentContext) => {
    setActiveContext(context);
    
    // Add a context change message
    const contextMessage: CommandMessage = {
      id: generateId(),
      content: `Switching to ${context.toUpperCase()} preference. I'll still auto-detect context from your queries, but will prioritize this domain when appropriate. How may I assist you?`,
      sender: 'agent',
      timestamp: new Date(),
      context
    };
    
    setMessages(prev => [...prev, contextMessage]);
  };

  // Toggle expanded state
  const toggleExpanded = () => {
    setExpanded(prev => !prev);
    if (minimized) setMinimized(false);
  };

  // Toggle minimized state
  const toggleMinimized = () => {
    setMinimized(prev => !prev);
  };

  // Get the appropriate context icon
  const getContextIcon = () => {
    switch (activeContext) {
      case 'operations':
        return <Shield className="h-4 w-4" />;
      case 'career':
        return <User className="h-4 w-4" />;
      case 'technical':
        return <Cpu className="h-4 w-4" />;
      default:
        return <Terminal className="h-4 w-4" />;
    }
  };

  // Format message content
  const formatMessageContent = (message: CommandMessage) => {
    // Split message by lines for code-like formatting
    return message.content.split('\n').map((line, i) => (
      <div key={i} className="whitespace-pre-wrap">{line}</div>
    ));
  };

  return (
    <motion.div 
      className="fixed bottom-0 left-0 right-0 z-50 flex flex-col"
      initial={{ y: minimized ? 'calc(100% - 40px)' : 0 }}
      animate={{ y: minimized ? 'calc(100% - 40px)' : 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header bar - always visible */}
      <div 
        className="bg-black/90 border-t border-zinc-800 py-2 px-4 flex items-center justify-between cursor-pointer"
        onClick={toggleMinimized}
      >
        <div className="flex items-center space-x-2">
          <Command className="h-4 w-4 text-zinc-400" />
          <VoynichGlyph symbol="∯" color="phosphor" size="sm" />
          <span className="text-zinc-300 font-mono text-sm">NIGEL AGENT INTERFACE</span>
          <span className="text-xs px-2 py-0.5 bg-zinc-800 text-zinc-400 rounded-md flex items-center gap-1.5">
            {getContextIcon()}
            {activeContext.toUpperCase()}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          {!minimized && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 w-6 p-0 rounded-full"
              onClick={(e) => {
                e.stopPropagation();
                toggleExpanded();
              }}
            >
              {expanded ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            </Button>
          )}
          
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-6 w-6 p-0 rounded-full"
            onClick={(e) => {
              e.stopPropagation();
              toggleMinimized();
            }}
          >
            {minimized ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </Button>
        </div>
      </div>
      
      {/* Main content */}
      {!minimized && (
        <motion.div 
          className={`bg-black/95 border-t border-zinc-800 text-white ${expanded ? 'h-80' : 'h-40'}`}
          initial={{ height: expanded ? 320 : 160 }}
          animate={{ height: expanded ? 320 : 160 }}
          transition={{ duration: 0.3 }}
        >
          <div className="grid grid-cols-12 h-full">
            {/* Left sidebar when expanded */}
            {expanded && (
              <div className="col-span-2 border-r border-zinc-800 p-3">
                <Tabs value={activeContext} onValueChange={(v) => handleContextChange(v as AgentContext)}>
                  <TabsList className="grid grid-cols-1 bg-zinc-900 rounded-md h-auto">
                    <TabsTrigger value="operations" className="py-2 data-[state=active]:bg-zinc-800">
                      <div className="flex flex-col items-center justify-center space-y-1">
                        <Shield className="h-4 w-4" />
                        <span className="text-xs">Operations</span>
                      </div>
                    </TabsTrigger>
                    <TabsTrigger value="career" className="py-2 data-[state=active]:bg-zinc-800">
                      <div className="flex flex-col items-center justify-center space-y-1">
                        <User className="h-4 w-4" />
                        <span className="text-xs">Career</span>
                      </div>
                    </TabsTrigger>
                    <TabsTrigger value="technical" className="py-2 data-[state=active]:bg-zinc-800">
                      <div className="flex flex-col items-center justify-center space-y-1">
                        <Cpu className="h-4 w-4" />
                        <span className="text-xs">Technical</span>
                      </div>
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            )}
            
            {/* Main chat area */}
            <div className={`${expanded ? 'col-span-10' : 'col-span-12'} flex flex-col`}>
              <ScrollArea className="flex-1 p-3">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`mb-2 font-mono text-sm ${
                      message.sender === 'user' ? 'text-blue-400' : 'text-green-400'
                    }`}
                  >
                    <div className="flex items-start">
                      <div className="shrink-0 w-20 text-xs opacity-70">
                        {message.sender === 'user' ? 'USER{`>`}' : 'NIGEL{`>`}'}
                      </div>
                      <div className="flex-1">
                        {message.isProcessing ? (
                          <div className="flex items-center space-x-2">
                            <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                            <span>Processing command...</span>
                          </div>
                        ) : (
                          formatMessageContent(message)
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </ScrollArea>
              
              {/* Input form */}
              <div className="p-3 border-t border-zinc-800">
                <form onSubmit={handleSubmit} className="flex items-center space-x-2">
                  <div className="w-20 text-xs opacity-70 font-mono">COMMAND{`>`}</div>
                  <div className="relative flex-1">
                    <Input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Enter command or query..."
                      className="bg-zinc-900 border-zinc-700 text-white font-mono"
                      disabled={isSubmitting}
                    />
                  </div>
                  <Button 
                    type="submit" 
                    size="sm" 
                    variant="outline"
                    className="bg-zinc-800 hover:bg-zinc-700 border-zinc-700"
                    disabled={isSubmitting}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default AgentCommandLine;