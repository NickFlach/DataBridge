import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Message } from "@/types";
import { apiRequest } from "@/lib/queryClient";
import { useWebSocket } from "@/context/WebSocketContext";
import { useEffect } from "react";

export function useEncryptedComms() {
  const { lastMessage, isConnected, sendMessage: sendWebSocketMessage } = useWebSocket();
  const queryClient = useQueryClient();

  // Query for initial messages data
  const { data, isLoading, error } = useQuery<Message[]>({
    queryKey: ['/api/messages'],
    retry: false,
    staleTime: 10000 // 10 seconds
  });

  // Update messages when receiving websocket messages
  useEffect(() => {
    if (lastMessage && lastMessage.type === 'message') {
      queryClient.setQueryData(['/api/messages'], (oldData: Message[] = []) => {
        const newMessage = lastMessage.data;
        // Check if message already exists to prevent duplicates
        const exists = oldData.some(msg => msg.id === newMessage.id);
        if (exists) return oldData;
        return [...oldData, newMessage];
      });
    }
  }, [lastMessage, queryClient]);

  // Mutation for sending new message
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest('POST', '/api/messages', { content });
      return response.json();
    },
    onSuccess: (newMessage) => {
      queryClient.setQueryData(['/api/messages'], (oldData: Message[] = []) => {
        return [...oldData, newMessage];
      });
      
      // Also send through WebSocket for real-time delivery to other clients
      if (isConnected) {
        sendWebSocketMessage({
          type: 'message',
          data: newMessage
        });
      }
    },
  });

  const sendMessage = useCallback((content: string) => {
    sendMessageMutation.mutate(content);
  }, [sendMessageMutation]);

  return {
    messages: data || [],
    sendMessage,
    isLoading: isLoading || sendMessageMutation.isPending,
    error: error || sendMessageMutation.error
  };
}
