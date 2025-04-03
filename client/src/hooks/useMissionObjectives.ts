import { useState, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Objective } from "@/types";
import { useWebSocket } from "@/context/WebSocketContext";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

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

  // Mutation for adding a new objective
  const addObjectiveMutation = useMutation({
    mutationFn: async (objectiveData: { description: string, priority: string, assignedTo: string }) => {
      return apiRequest(
        'POST',
        '/api/objectives',
        objectiveData
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/objectives'] });
      toast({
        title: "Objective added",
        description: "New mission objective has been registered",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to add objective",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    }
  });

  const addObjective = (objectiveData: { description: string, priority: string, assignedTo: string }) => {
    return addObjectiveMutation.mutate(objectiveData);
  };

  return {
    objectives: data || [],
    isLoading,
    error,
    addObjective,
    isAddingObjective: addObjectiveMutation.isPending
  };
}
