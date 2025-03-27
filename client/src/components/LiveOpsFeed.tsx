import React, { useState, useEffect } from 'react';
import { useWebSocket } from '@/lib/websocket';
import { FeedItem } from '@/types';
import { useQuery } from '@tanstack/react-query';

const LiveOpsFeed: React.FC = () => {
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [command, setCommand] = useState('');
  const { socket, sendMessage } = useWebSocket();
  
  // Fetch initial feed items
  const { data } = useQuery<FeedItem[]>({
    queryKey: ['/api/ops/feed'],
  });
  
  useEffect(() => {
    if (data) {
      setFeedItems(data);
    }
  }, [data]);
  
  // Listen for new feed items from WebSocket
  useEffect(() => {
    if (!socket) return;
    
    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.type === 'FEED_UPDATE') {
        setFeedItems(prevItems => [data.item, ...prevItems].slice(0, 20));
      }
    };
    
    socket.addEventListener('message', handleMessage);
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket]);
  
  const handleSubmitCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;
    
    sendMessage({
      type: 'COMMAND',
      command: command
    });
    
    setCommand('');
  };
  
  return (
    <div className="panel rounded-lg p-4 h-[calc(70vh-2rem)] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-phosphor-500 font-mono text-sm uppercase tracking-wider flex items-center">
          <i className="fas fa-satellite-dish mr-2"></i> Live Ops Feed
        </h2>
        <span className="text-xs text-static-100/40 font-mono">LIVE</span>
      </div>
      
      <div className="flex-grow overflow-y-auto space-y-4 pr-2">
        {feedItems.map((item, index) => (
          <div className="flex space-x-3" key={item.id || index}>
            <div className="flex-shrink-0 mt-1">
              <div className={`h-8 w-8 bg-obsidian-800 rounded-full border ${item.type === 'alert' ? 'border-danger/30' : item.type === 'encrypted' ? 'border-amber-500/30' : 'border-phosphor-500/30'} flex items-center justify-center`}>
                <span className={`text-xs ${item.type === 'alert' ? 'text-danger' : item.type === 'encrypted' ? 'text-amber-500' : 'text-phosphor-500'}`}>
                  {item.agentInitials}
                </span>
              </div>
            </div>
            <div className="flex-grow">
              <div className="flex items-center justify-between">
                <span className={`text-xs ${item.type === 'alert' ? 'text-danger' : 'text-static-100'} font-semibold`}>
                  {item.agent}
                </span>
                <span className="text-xxs text-static-100/40">{item.timestamp}</span>
              </div>
              {item.type === 'encrypted' ? (
                <p className="text-xs encrypted-text mt-1 bg-obsidian-800 p-2 rounded">
                  <span className="text-amber-500">[ENCRYPTED]</span> {item.message}
                </p>
              ) : item.type === 'alert' ? (
                <p className="text-xs text-danger/80 mt-1 bg-danger/10 p-2 rounded border border-danger/20">
                  {item.message}
                </p>
              ) : (
                <p className="text-xs text-static-100/80 mt-1">
                  {item.message}
                </p>
              )}
              
              {item.progress !== undefined && (
                <div className="mt-2 h-1 bg-obsidian-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-phosphor-500/50 animate-pulse" 
                    style={{ width: `${item.progress}%` }}
                  ></div>
                </div>
              )}
              
              {item.actions && (
                <div className="mt-2 flex space-x-2">
                  {item.actions.map((action, idx) => (
                    <button 
                      key={idx}
                      onClick={() => sendMessage({ type: 'ACTION', actionId: action.id, feedItemId: item.id })}
                      className="text-xxs bg-obsidian-800 text-static-100 py-1 px-2 rounded hover:bg-obsidian-700 transition-colors"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              )}
              
              {item.reference && (
                <div className="mt-2 text-xxs text-static-100/40">
                  REF: {item.reference}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-3 pt-3 border-t border-obsidian-700">
        <form onSubmit={handleSubmitCommand} className="flex items-center space-x-2">
          <input 
            type="text" 
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Enter command..." 
            className="w-full bg-obsidian-800 border border-obsidian-700 rounded px-3 py-2 text-sm text-static-100 focus:border-phosphor-500/50 focus:outline-none"
          />
          <button 
            type="submit"
            className="bg-phosphor-500/20 text-phosphor-500 rounded p-2 hover:bg-phosphor-500/30 transition-colors"
          >
            <i className="fas fa-terminal"></i>
          </button>
        </form>
      </div>
    </div>
  );
};

export default LiveOpsFeed;
