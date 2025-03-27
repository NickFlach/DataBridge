import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SystemMetrics } from "@/types";
import { useWebSocket } from "@/context/WebSocketContext";

export function useSystemMetrics() {
  const { lastMessage, isConnected } = useWebSocket();
  const queryClient = useQueryClient();
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  // Query for initial metrics data
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/metrics'],
    retry: false,
    staleTime: 30000 // 30 seconds
  });

  // Update metrics when receiving websocket messages
  useEffect(() => {
    if (lastMessage && lastMessage.type === 'metrics') {
      queryClient.setQueryData(['/api/metrics'], lastMessage.data);
      setLastUpdated(Date.now());
    }
  }, [lastMessage, queryClient]);

  // Set up periodic polling as fallback if WebSocket is disconnected
  useEffect(() => {
    if (!isConnected) {
      const interval = setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
      }, 30000); // Poll every 30 seconds as fallback
      
      return () => clearInterval(interval);
    }
  }, [isConnected, queryClient]);

  // Default metrics if data isn't loaded yet
  const defaultMetrics: SystemMetrics = {
    cpuLoad: 0,
    apiResponse: 0,
    serviceHealth: {
      overall: "UNKNOWN",
      services: {
        db: 0,
        api: 0,
        web: 0
      }
    }
  };

  return {
    metrics: data || defaultMetrics,
    lastUpdated,
    isLoading,
    error
  };
}
