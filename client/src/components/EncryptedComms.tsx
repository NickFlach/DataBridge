import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from '@/lib/websocket';
import { Message } from '@/types';
import { apiRequest } from '@/lib/queryClient';

const EncryptedComms: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [encryptMessage, setEncryptMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { socket, sendMessage } = useWebSocket();
  
  // Fetch initial messages
  const { data } = useQuery<Message[]>({
    queryKey: ['/api/comms/messages'],
  });
  
  useEffect(() => {
    if (data) {
      setMessages(data);
    }
  }, [data]);
  
  // Listen for new messages
  useEffect(() => {
    if (!socket) return;
    
    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.type === 'NEW_MESSAGE') {
        setMessages(prev => [...prev, data.message]);
        
        // Scroll to bottom on new message
        setTimeout(() => {
          scrollToBottom();
        }, 100);
      }
    };
    
    socket.addEventListener('message', handleMessage);
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket]);
  
  // Auto-scroll to the bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    
    try {
      await apiRequest('POST', '/api/comms/messages', {
        content: newMessage,
        encrypted: encryptMessage
      });
      
      // Message will be added via WebSocket
      setNewMessage('');
      setEncryptMessage(false);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };
  
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };
  
  return (
    <div className="panel rounded-lg p-4 h-[calc(45vh-1rem)]">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-phosphor-500 font-mono text-sm uppercase tracking-wider">
          <i className="fas fa-lock mr-2"></i> Encrypted Comms
        </h2>
        <div className="flex items-center text-xs text-static-100/40 font-mono">
          <span className="h-2 w-2 rounded-full bg-phosphor-500 animate-pulse-slow mr-2"></span>
          SECURE CHANNEL
        </div>
      </div>
      
      <div className="h-[calc(100%-6rem)] overflow-y-auto pr-2 space-y-4">
        {messages.map((message) => (
          <div className={`flex ${message.isFromCurrentUser ? 'justify-end' : ''}`} key={message.id}>
            <div className="max-w-[80%]">
              <div className={`${
                message.isFromCurrentUser 
                  ? 'bg-phosphor-500/10 border border-phosphor-500/20' 
                  : message.encrypted
                    ? 'bg-obsidian-800 encrypted-text'
                    : 'bg-obsidian-800'
              } p-3 rounded-lg`}>
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-medium ${
                    message.encrypted
                      ? 'text-amber-500'
                      : message.isFromCurrentUser
                        ? 'text-static-100'
                        : 'text-phosphor-500'
                  }`}>
                    {message.encrypted && <i className="fas fa-shield-alt mr-1"></i>}
                    {message.encrypted ? 'ENCRYPTED MESSAGE' : message.sender}
                  </span>
                  <span className="text-xxs text-static-100/40">{formatTime(message.timestamp)}</span>
                </div>
                <p className={`text-xs ${
                  message.encrypted
                    ? 'text-amber-500/80'
                    : 'text-static-100/80'
                }`}>
                  {message.encrypted ? '[TAP TO DECRYPT] ' : ''}
                  {message.content}
                </p>
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="mt-3 pt-3 border-t border-obsidian-700">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
          <input 
            type="text" 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Enter secure message..." 
            className="w-full bg-obsidian-800 border border-obsidian-700 rounded px-3 py-2 text-sm text-static-100 focus:border-phosphor-500/50 focus:outline-none"
          />
          <button 
            type="submit"
            className="bg-phosphor-500/20 text-phosphor-500 rounded p-2 hover:bg-phosphor-500/30 transition-colors"
          >
            <i className="fas fa-paper-plane"></i>
          </button>
          <button 
            type="button"
            className={`${
              encryptMessage 
                ? 'bg-amber-500/40 text-amber-500' 
                : 'bg-amber-500/20 text-amber-500'
            } rounded p-2 hover:bg-amber-500/30 transition-colors`}
            onClick={() => setEncryptMessage(!encryptMessage)}
          >
            <i className="fas fa-lock"></i>
          </button>
        </form>
      </div>
    </div>
  );
};

export default EncryptedComms;
