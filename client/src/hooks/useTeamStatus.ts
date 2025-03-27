import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TeamMember } from "@/types";
import { useWebSocket } from "@/context/WebSocketContext";

export function useTeamStatus() {
  const { lastMessage, isConnected } = useWebSocket();
  const queryClient = useQueryClient();

  // Query for initial team data
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/team'],
    retry: false,
    staleTime: 60000 // 1 minute
  });

  // Update team status when receiving websocket messages
  useEffect(() => {
    if (lastMessage && lastMessage.type === 'team') {
      queryClient.setQueryData(['/api/team'], lastMessage.data);
    }
  }, [lastMessage, queryClient]);

  // Set up periodic polling as fallback if WebSocket is disconnected
  useEffect(() => {
    if (!isConnected) {
      const interval = setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/team'] });
      }, 60000); // Poll every minute as fallback
      
      return () => clearInterval(interval);
    }
  }, [isConnected, queryClient]);

  return {
    teamMembers: data || [],
    isLoading,
    error
  };
}
