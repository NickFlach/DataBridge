import { createContext, useContext, useCallback, useState, useEffect, ReactNode, useRef } from "react";
import { 
  connectWebSocket, 
  disconnectWebSocket, 
  subscribeToMessages, 
  subscribeToConnectionState, 
  sendWebSocketMessage, 
  getWebSocketInstance,
  forceReconnect
} from "@/lib/websocket";
import { WebSocketMessage } from "@/types/index";
import { useToast } from "@/hooks/use-toast";

interface WebSocketContextType {
  isConnected: boolean;
  isAuthenticated: boolean;
  connect: () => void;
  disconnect: () => void;
  authenticate: () => Promise<boolean>;
  sendMessage: (message: any, retryOptions?: any) => boolean;
  lastMessage: WebSocketMessage | null;
  socket: any;
  reconnect: () => void;
}

export const WebSocketContext = createContext<WebSocketContextType>({
  isConnected: false,
  isAuthenticated: false,
  connect: () => {},
  disconnect: () => {},
  authenticate: async () => false,
  sendMessage: () => false,
  lastMessage: null,
  socket: null,
  reconnect: () => {},
});

export const useWebSocket = () => useContext(WebSocketContext);

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketProvider = ({ children }: WebSocketProviderProps) => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const [socket, setSocket] = useState<any>(null);
  const [authResponseReceived, setAuthResponseReceived] = useState<boolean>(false);
  const [authSuccess, setAuthSuccess] = useState<boolean>(false);
  const authPromiseResolveRef = useRef<((value: boolean) => void) | null>(null);
  const { toast } = useToast();

  // Handle incoming messages
  const handleMessage = useCallback((data: WebSocketMessage) => {
    // Set the last message for components to access
    setLastMessage(data);
    
    // Handle authentication response messages
    if (data.type === 'auth_response') {
      setAuthResponseReceived(true);
      setAuthSuccess(!!data.success);
      
      // If we have a pending auth promise, resolve it
      if (authPromiseResolveRef.current) {
        authPromiseResolveRef.current(!!data.success);
        authPromiseResolveRef.current = null;
      }
      
      // Update authentication state
      setIsAuthenticated(!!data.success);
      
      // Show toast on authentication result
      if (data.success) {
        toast({
          title: "WebSocket authenticated",
          description: data.message || "Secure real-time connection established",
          variant: "default",
        });
      } else {
        toast({
          title: "WebSocket authentication failed",
          description: data.message || "Unable to establish secure connection",
          variant: "destructive",
        });
      }
    }
  }, [toast]);

  // Track previous connection state to avoid showing duplicate toasts
  const prevConnectedRef = useRef<boolean | null>(null);
  
  // Handle connection state changes
  const handleConnectionChange = useCallback((connected: boolean) => {
    // Only update UI state if it actually changed
    setIsConnected(connected);
    
    // If disconnected, also reset authentication state
    if (!connected) {
      setIsAuthenticated(false);
      setAuthResponseReceived(false);
      setAuthSuccess(false);
    }
    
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
    // Reset authentication state
    setIsAuthenticated(false);
    setAuthResponseReceived(false);
    setAuthSuccess(false);
  }, []);
  
  // Force reconnect WebSocket
  const reconnect = useCallback(() => {
    console.log("Forcing WebSocket reconnection");
    forceReconnect();
    // Reset authentication state
    setIsAuthenticated(false);
    setAuthResponseReceived(false);
    setAuthSuccess(false);
  }, []);

  // Authenticate WebSocket connection
  const authenticate = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => {
      // Store the resolve function to be called when we get a response
      authPromiseResolveRef.current = resolve;
      
      // Send authentication message
      const result = sendWebSocketMessage({
        type: 'auth',
        timestamp: Date.now()
      }, {
        maxRetries: 3,
        retryDelay: 1000
      });
      
      // If sending failed immediately, resolve with failure
      if (!result) {
        console.error("Failed to send authentication message");
        resolve(false);
        authPromiseResolveRef.current = null;
        
        // Set a timeout to auto-resolve if no response
        setTimeout(() => {
          if (authPromiseResolveRef.current) {
            console.warn("No authentication response received, timing out");
            authPromiseResolveRef.current(false);
            authPromiseResolveRef.current = null;
          }
        }, 5000);
      }
    });
  }, []);

  // Send a message through WebSocket with enhanced options
  const sendMessage = useCallback((message: any, retryOptions: any = {}): boolean => {
    return sendWebSocketMessage(message, retryOptions);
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
    
    // Initialize connection
    connect();
    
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
  }, [handleMessage, handleConnectionChange, connect, disconnectWebSocket]);
  
  // Update socket reference whenever the connection changes
  useEffect(() => {
    setSocket(getWebSocketInstance());
  }, [isConnected]);

  return (
    <WebSocketContext.Provider 
      value={{ 
        isConnected, 
        isAuthenticated,
        connect, 
        disconnect, 
        authenticate,
        sendMessage, 
        lastMessage, 
        socket,
        reconnect
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};
