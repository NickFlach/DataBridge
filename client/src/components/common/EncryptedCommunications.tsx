import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useWebSocket } from '@/context/WebSocketContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import VoynichGlyph from '../VoynichGlyph';
import { Shield, Lock, AlertTriangle, Send, RefreshCw, KeyRound } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Basic XOR encryption for demo purposes
// In a real implementation, we'd use a proper encryption library
const xorEncrypt = (text: string, key: string): string => {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result);
};

const xorDecrypt = (encryptedText: string, key: string): string => {
  try {
    const decoded = atob(encryptedText);
    let result = '';
    for (let i = 0; i < decoded.length; i++) {
      result += String.fromCharCode(decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
  } catch (e) {
    console.error('Decryption error:', e);
    return '[DECRYPTION FAILED]';
  }
};

interface Message {
  id: string;
  sender: string;
  content: string;
  encrypted: boolean;
  timestamp: string;
  keySeries?: number;
}

const SAMPLE_MESSAGES: Message[] = [
  {
    id: 'm1',
    sender: 'SYSTEM',
    content: 'Secure communications channel established',
    encrypted: false,
    timestamp: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 'm2',
    sender: 'FLAUKOWSKI',
    content: xorEncrypt('Field team deployed to coordinates 34.05, -118.25', 'alpha-secure-123'),
    encrypted: true,
    timestamp: new Date(Date.now() - 2400000).toISOString(),
    keySeries: 1
  },
  {
    id: 'm3',
    sender: 'WATSON',
    content: xorEncrypt('Confirmed. Monitoring system active', 'alpha-secure-123'),
    encrypted: true,
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    keySeries: 1
  },
  {
    id: 'm4',
    sender: 'SYSTEM',
    content: 'WARNING: Potential intrusion attempt detected',
    encrypted: false,
    timestamp: new Date(Date.now() - 900000).toISOString()
  },
  {
    id: 'm5',
    sender: 'FLAUKOWSKI',
    content: xorEncrypt('Switching to backup channel. New key rotation in effect.', 'beta-secure-456'),
    encrypted: true,
    timestamp: new Date(Date.now() - 600000).toISOString(),
    keySeries: 2
  },
];

const ENCRYPTION_KEYS = {
  1: 'alpha-secure-123',
  2: 'beta-secure-456',
  3: 'gamma-secure-789'
};

const EncryptedCommunications: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(SAMPLE_MESSAGES);
  const [newMessage, setNewMessage] = useState('');
  const [encrypting, setEncrypting] = useState(true);
  const [activeKeySeries, setActiveKeySeries] = useState(2);
  const [channelStatus, setChannelStatus] = useState<'secure' | 'warning' | 'compromised'>('secure');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { isConnected, sendMessage } = useWebSocket();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // WebSocket integration for real implementation
  useEffect(() => {
    const handleIncomingMessage = (data: any) => {
      if (data.type === 'secure_message') {
        const newMsg: Message = {
          id: `m${Date.now()}`,
          sender: data.sender || 'UNKNOWN',
          content: data.content,
          encrypted: data.encrypted || false,
          timestamp: new Date().toISOString(),
          keySeries: data.keySeries
        };
        
        setMessages(prev => [...prev, newMsg]);
      }
    };
    
    const unsubscribe = subscribeToMessages(handleIncomingMessage);
    
    // Simulate occasional channel status changes for demo
    const statusInterval = setInterval(() => {
      const random = Math.random();
      if (random > 0.9) {
        setChannelStatus('warning');
        setTimeout(() => setChannelStatus('secure'), 5000);
      } else if (random < 0.05) {
        setChannelStatus('compromised');
        setTimeout(() => setChannelStatus('warning'), 5000);
        setTimeout(() => setChannelStatus('secure'), 10000);
      }
    }, 30000);
    
    return () => {
      unsubscribe();
      clearInterval(statusInterval);
    };
  }, []);

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    
    const messageContent = encrypting
      ? xorEncrypt(newMessage, ENCRYPTION_KEYS[activeKeySeries as keyof typeof ENCRYPTION_KEYS])
      : newMessage;
    
    const newMsg: Message = {
      id: `m${Date.now()}`,
      sender: 'FLAUKOWSKI', // Would be the current user's codename
      content: messageContent,
      encrypted: encrypting,
      timestamp: new Date().toISOString(),
      keySeries: encrypting ? activeKeySeries : undefined
    };
    
    setMessages(prev => [...prev, newMsg]);
    
    // In a real implementation, we'd send this via WebSocket
    if (isConnected) {
      sendMessage({
        type: 'secure_message',
        data: {
          sender: 'FLAUKOWSKI',
          content: messageContent,
          encrypted: encrypting,
          keySeries: encrypting ? activeKeySeries : undefined
        }
      });
    }
    
    setNewMessage('');
  };

  const rotateKey = () => {
    setActiveKeySeries(prev => (prev % 3) + 1);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getChannelStatusBadge = () => {
    switch (channelStatus) {
      case 'secure':
        return <Badge variant="outline" className="bg-green-900/20 text-green-400 border-green-700">SECURE</Badge>;
      case 'warning':
        return <Badge variant="outline" className="bg-amber-900/20 text-amber-400 border-amber-700">CAUTION</Badge>;
      case 'compromised':
        return <Badge variant="outline" className="bg-red-900/20 text-red-400 border-red-700">COMPROMISED</Badge>;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  const subscribeToMessages = (callback: (data: any) => void) => {
    // This would be the WebSocket subscription in a real implementation
    return () => {}; // Return unsubscribe function
  };

  return (
    <Card className="bg-obsidian-dark border-obsidian-light h-full flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <VoynichGlyph symbol="⌘" color="amber" />
            <CardTitle className="text-phosphor text-sm font-alien">ENCRYPTED COMMS</CardTitle>
          </div>
          <div className="flex items-center space-x-2">
            {getChannelStatusBadge()}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-6 w-6 text-amber hover:text-amber/80"
                    onClick={rotateKey}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Rotate encryption key</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
        <CardDescription className="text-static-dark">
          <div className="flex items-center space-x-2">
            <Lock className="h-3 w-3" />
            <span>Key Series {activeKeySeries} Active • {encrypting ? 'Encryption Enabled' : 'Plain Text'}</span>
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow flex flex-col p-0">
        <ScrollArea className="flex-grow px-4 py-2 h-[350px]">
          <div className="space-y-2">
            {messages.map((msg) => (
              <div 
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'SYSTEM' ? 'items-center' : msg.sender === 'FLAUKOWSKI' ? 'items-end' : 'items-start'}`}
              >
                <div className={`max-w-[85%] ${msg.sender === 'SYSTEM' ? 'bg-obsidian-light/30 rounded px-3 py-1' : ''}`}>
                  {msg.sender !== 'SYSTEM' && (
                    <div className="flex items-center text-xs mb-1">
                      <span className={`font-mono ${msg.sender === 'FLAUKOWSKI' ? 'text-phosphor' : 'text-amber'}`}>
                        {msg.sender}
                      </span>
                      <span className="text-static-dark mx-2">•</span>
                      <span className="text-static-dark">{formatTime(msg.timestamp)}</span>
                      {msg.encrypted && (
                        <div className="ml-2 flex items-center text-static-dark">
                          <Shield className="h-3 w-3 mr-1" />
                          <span className="text-[10px]">KEY-{msg.keySeries}</span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className={`rounded-lg px-3 py-2 
                    ${msg.sender === 'SYSTEM' ? 'text-static-dark text-xs' : 
                      msg.sender === 'FLAUKOWSKI' ? 
                        (msg.encrypted ? 'bg-phosphor/10 border border-phosphor/20' : 'bg-obsidian-light/50') :
                        (msg.encrypted ? 'bg-amber/10 border border-amber/20' : 'bg-obsidian-light/50')}
                  `}>
                    {msg.encrypted ? (
                      <>
                        {/* Try to decrypt if we have the key for this message */}
                        {msg.keySeries && ENCRYPTION_KEYS[msg.keySeries as keyof typeof ENCRYPTION_KEYS] ? (
                          xorDecrypt(msg.content, ENCRYPTION_KEYS[msg.keySeries as keyof typeof ENCRYPTION_KEYS])
                        ) : (
                          <div className="flex items-center text-danger">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            <span>[ENCRYPTED WITH UNKNOWN KEY]</span>
                          </div>
                        )}
                        <div className="text-[8px] mt-1 text-static-dark font-mono opacity-70">
                          {msg.content.substring(0, 20)}...
                        </div>
                      </>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
        
        <div className="p-3 border-t border-obsidian-light">
          <div className="flex items-center space-x-2">
            <div className="flex-grow">
              <Input
                placeholder="Enter secure message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                className="bg-obsidian border-obsidian-light focus-visible:ring-phosphor"
              />
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className={`h-8 w-8 ${encrypting ? 'text-phosphor' : 'text-static-dark'}`}
                    onClick={() => setEncrypting(!encrypting)}
                  >
                    <KeyRound className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{encrypting ? 'Disable' : 'Enable'} encryption</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Button 
              onClick={handleSendMessage} 
              variant="default" 
              className="bg-phosphor hover:bg-phosphor/80 text-black"
              disabled={!newMessage.trim()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EncryptedCommunications;