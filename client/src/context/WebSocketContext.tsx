import { createContext, useContext, useCallback, useState, useEffect, ReactNode } from "react";
import { connectWebSocket, disconnectWebSocket, subscribeToMessages, subscribeToConnectionState, sendWebSocketMessage } from "@/lib/websocket";
import { WebSocketMessage } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface WebSocketContextType {
  isConnected: boolean;
  connect: () => void;
  disconnect: () => void;
  sendMessage: (message: any) => boolean;
  lastMessage: WebSocketMessage | null;
}

const WebSocketContext = createContext<WebSocketContextType>({
  isConnected: false,
  connect: () => {},
  disconnect: () => {},
  sendMessage: () => false,
  lastMessage: null,
});

export const useWebSocket = () => useContext(WebSocketContext);

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketProvider = ({ children }: WebSocketProviderProps) => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const { toast } = useToast();

  // Handle incoming messages
  const handleMessage = useCallback((data: WebSocketMessage) => {
    setLastMessage(data);
  }, []);

  // Handle connection state changes
  const handleConnectionChange = useCallback((connected: boolean) => {
    setIsConnected(connected);
    
    if (connected) {
      toast({
        title: "Connection established",
        description: "Real-time data synchronization active",
        variant: "default",
      });
    } else {
      toast({
        title: "Connection lost",
        description: "Attempting to reconnect...",
        variant: "destructive",
      });
    }
  }, [toast]);

  // Connect to WebSocket
  const connect = useCallback(() => {
    connectWebSocket();
  }, []);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    disconnectWebSocket();
  }, []);

  // Send a message through WebSocket
  const sendMessage = useCallback((message: any): boolean => {
    return sendWebSocketMessage(message);
  }, []);

  // Subscribe to WebSocket messages and connection state on mount
  useEffect(() => {
    const messageUnsubscribe = subscribeToMessages(handleMessage);
    const connectionUnsubscribe = subscribeToConnectionState(handleConnectionChange);
    
    return () => {
      messageUnsubscribe();
      connectionUnsubscribe();
      disconnectWebSocket();
    };
  }, [handleMessage, handleConnectionChange]);

  return (
    <WebSocketContext.Provider value={{ isConnected, connect, disconnect, sendMessage, lastMessage }}>
      {children}
    </WebSocketContext.Provider>
  );
};
