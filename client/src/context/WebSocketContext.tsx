import { createContext, useContext, useCallback, useState, useEffect, ReactNode, useRef } from "react";
import { connectWebSocket, disconnectWebSocket, subscribeToMessages, subscribeToConnectionState, sendWebSocketMessage, getWebSocketInstance } from "@/lib/websocket";
import { WebSocketMessage } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface WebSocketContextType {
  isConnected: boolean;
  connect: () => void;
  disconnect: () => void;
  sendMessage: (message: any) => boolean;
  lastMessage: WebSocketMessage | null;
  socket: any;
}

export const WebSocketContext = createContext<WebSocketContextType>({
  isConnected: false,
  connect: () => {},
  disconnect: () => {},
  sendMessage: () => false,
  lastMessage: null,
  socket: null,
});

export const useWebSocket = () => useContext(WebSocketContext);

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketProvider = ({ children }: WebSocketProviderProps) => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const [socket, setSocket] = useState<any>(null);
  const { toast } = useToast();

  // Handle incoming messages
  const handleMessage = useCallback((data: WebSocketMessage) => {
    setLastMessage(data);
  }, []);

  // Track previous connection state to avoid showing duplicate toasts
  const prevConnectedRef = useRef<boolean | null>(null);
  
  // Handle connection state changes
  const handleConnectionChange = useCallback((connected: boolean) => {
    // Only update UI state if it actually changed
    setIsConnected(connected);
    
    // Only show toasts when the state actually changes (not on initial connection)
    if (prevConnectedRef.current !== null) {
      if (connected && !prevConnectedRef.current) {
        // Only show reconnection success toast if we previously were disconnected
        toast({
          title: "Connection established",
          description: "Real-time data synchronization active",
          variant: "default",
        });
      } else if (!connected && prevConnectedRef.current) {
        // Only show disconnect toast if we were previously connected
        toast({
          title: "Connection lost",
          description: "Attempting to reconnect...",
          variant: "destructive",
        });
      }
    }
    
    // Update reference for next time
    prevConnectedRef.current = connected;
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
    // Safely subscribe to messages with error handling
    let messageUnsubscribe: (() => void) | undefined;
    try {
      messageUnsubscribe = subscribeToMessages(handleMessage);
    } catch (error) {
      console.error("Failed to subscribe to messages:", error);
      // Provide fallback empty function if subscription fails
      messageUnsubscribe = () => {};
    }
    
    // Safely subscribe to connection state with error handling
    let connectionUnsubscribe: (() => void) | undefined;
    try {
      connectionUnsubscribe = subscribeToConnectionState(handleConnectionChange);
    } catch (error) {
      console.error("Failed to subscribe to connection state:", error);
      // Provide fallback empty function if subscription fails
      connectionUnsubscribe = () => {};
    }
    
    // Cleanup function
    return () => {
      try {
        if (typeof messageUnsubscribe === 'function') {
          messageUnsubscribe();
        }
      } catch (error) {
        console.error("Error unsubscribing from messages:", error);
      }
      
      try {
        if (typeof connectionUnsubscribe === 'function') {
          connectionUnsubscribe();
        }
      } catch (error) {
        console.error("Error unsubscribing from connection state:", error);
      }
      
      try {
        disconnectWebSocket();
      } catch (error) {
        console.error("Error disconnecting WebSocket:", error);
      }
    };
  }, [handleMessage, handleConnectionChange]);
  
  // Update socket reference whenever the connection changes
  useEffect(() => {
    setSocket(getWebSocketInstance());
  }, [isConnected]);

  return (
    <WebSocketContext.Provider value={{ isConnected, connect, disconnect, sendMessage, lastMessage, socket }}>
      {children}
    </WebSocketContext.Provider>
  );
};
