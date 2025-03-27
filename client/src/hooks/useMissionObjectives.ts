import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Objective } from "@/types";
import { useWebSocket } from "@/context/WebSocketContext";

export function useMissionObjectives() {
  const { lastMessage, isConnected } = useWebSocket();
  const queryClient = useQueryClient();

  // Query for initial objectives data
  const { data, isLoading, error } = useQuery<Objective[]>({
    queryKey: ['/api/objectives'],
    retry: false,
    staleTime: 60000 // 1 minute
  });

  // Update objectives when receiving websocket messages
  useEffect(() => {
    if (lastMessage && lastMessage.type === 'objective') {
      queryClient.setQueryData(['/api/objectives'], lastMessage.data);
    }
  }, [lastMessage, queryClient]);

  // Set up periodic polling as fallback if WebSocket is disconnected
  useEffect(() => {
    if (!isConnected) {
      const interval = setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/objectives'] });
      }, 60000); // Poll every minute as fallback
      
      return () => clearInterval(interval);
    }
  }, [isConnected, queryClient]);

  return {
    objectives: data || [],
    isLoading,
    error
  };
}
