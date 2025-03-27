import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from '@/lib/websocket';
import { SystemMetrics } from '@/types';

const SystemVitals: React.FC = () => {
  const [metrics, setMetrics] = useState<SystemMetrics>({
    cpu: 0,
    memory: 0,
    apiResponse: 0,
    network: 0
  });
  
  const { socket } = useWebSocket();
  
  // Fetch initial metrics
  const { data } = useQuery<SystemMetrics>({
    queryKey: ['/api/system/metrics'],
    refetchInterval: 30000, // Refetch every 30 seconds
  });
  
  useEffect(() => {
    if (data) {
      setMetrics(data);
    }
  }, [data]);
  
  // Listen for live metric updates
  useEffect(() => {
    if (!socket) return;
    
    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.type === 'METRICS_UPDATE') {
        setMetrics(prev => ({
          ...prev,
          ...data.metrics
        }));
      }
    };
    
    socket.addEventListener('message', handleMessage);
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket]);
  
  // Calculate strokeDashoffset for circular progress bars
  const getStrokeDashoffset = (percent: number) => {
    const circumference = 2 * Math.PI * 44; // 2πr where r = 44
    return circumference - (circumference * percent) / 100;
  };
  
  return (
    <div className="panel rounded-lg p-4 h-[calc(40vh-1rem)]">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-phosphor-500 font-mono text-sm uppercase tracking-wider">
          <i className="fas fa-heartbeat mr-2"></i> System Vitals
        </h2>
        <div className="text-xs text-static-100/40 font-mono flex items-center">
          <span className="h-2 w-2 rounded-full bg-phosphor-500 animate-pulse-slow mr-2"></span>
          MONITORING
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 h-[calc(100%-2rem)]">
        {/* CPU Usage */}
        <div className="flex flex-col items-center justify-center relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <svg className="w-28 h-28 -rotate-90 transform" viewBox="0 0 100 100">
              <circle className="text-obsidian-700" strokeWidth="6" stroke="currentColor" fill="transparent" r="44" cx="50" cy="50" />
              <circle 
                className="text-phosphor-500" 
                strokeWidth="6" 
                stroke="currentColor" 
                fill="transparent" 
                r="44" 
                cx="50" 
                cy="50" 
                strokeDasharray="276.5" 
                strokeDashoffset={getStrokeDashoffset(metrics.cpu)} 
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-phosphor-500 text-xl font-mono font-bold">{metrics.cpu}%</span>
              <span className="text-xxs text-static-100/60 uppercase">CPU</span>
            </div>
          </div>
        </div>
        
        {/* Memory Usage */}
        <div className="flex flex-col items-center justify-center relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <svg className="w-28 h-28 -rotate-90 transform" viewBox="0 0 100 100">
              <circle className="text-obsidian-700" strokeWidth="6" stroke="currentColor" fill="transparent" r="44" cx="50" cy="50" />
              <circle 
                className="text-amber-500" 
                strokeWidth="6" 
                stroke="currentColor" 
                fill="transparent" 
                r="44" 
                cx="50" 
                cy="50" 
                strokeDasharray="276.5" 
                strokeDashoffset={getStrokeDashoffset(metrics.memory)} 
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-amber-500 text-xl font-mono font-bold">{metrics.memory}%</span>
              <span className="text-xxs text-static-100/60 uppercase">MEMORY</span>
            </div>
          </div>
        </div>
        
        {/* API Response Time */}
        <div className="flex flex-col space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-xxs text-static-100/60">API RESPONSE</span>
            <span className="text-xs text-phosphor-500 font-mono">{metrics.apiResponse}ms</span>
          </div>
          <div className="h-1 bg-obsidian-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-phosphor-500" 
              style={{ width: `${Math.min(metrics.apiResponse / 10, 100)}%` }}
            ></div>
          </div>
        </div>
        
        {/* Network Uptime */}
        <div className="flex flex-col space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-xxs text-static-100/60">NETWORK</span>
            <span className="text-xs text-phosphor-500 font-mono">{metrics.network}%</span>
          </div>
          <div className="h-1 bg-obsidian-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-phosphor-500" 
              style={{ width: `${metrics.network}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemVitals;
