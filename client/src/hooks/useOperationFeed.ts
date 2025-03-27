import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LogEntry } from "@/types";
import { apiRequest } from "@/lib/queryClient";
import { useWebSocket } from "@/context/WebSocketContext";
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

export function useOperationFeed() {
  const { lastMessage, isConnected } = useWebSocket();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Query for initial operations data
  const { data, isLoading, error } = useQuery<LogEntry[]>({
    queryKey: ['/api/operations'],
    retry: false,
    staleTime: 30000 // 30 seconds
  });

  // Update operations feed when receiving websocket messages
  useEffect(() => {
    if (lastMessage && lastMessage.type === 'operation') {
      queryClient.setQueryData(['/api/operations'], (oldData: LogEntry[] = []) => {
        const newEntry = lastMessage.data;
        return [newEntry, ...oldData].slice(0, 50); // Keep only the latest 50 entries
      });
    }
  }, [lastMessage, queryClient]);

  // Set up periodic polling as fallback if WebSocket is disconnected
  useEffect(() => {
    if (!isConnected) {
      const interval = setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/operations'] });
      }, 30000); // Poll every 30 seconds as fallback
      
      return () => clearInterval(interval);
    }
  }, [isConnected, queryClient]);

  // Mutation for adding new operation log
  const addOperationMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest('POST', '/api/operations', { message });
      return response.json();
    },
    onSuccess: (newOperation) => {
      queryClient.setQueryData(['/api/operations'], (oldData: LogEntry[] = []) => {
        return [newOperation, ...oldData].slice(0, 50);
      });
    },
  });

  const addOperationLog = useCallback((message: string) => {
    addOperationMutation.mutate(message);
  }, [addOperationMutation]);

  return {
    operationLogs: data || [],
    addOperationLog,
    isLoading: isLoading || addOperationMutation.isPending,
    error: error || addOperationMutation.error
  };
}
