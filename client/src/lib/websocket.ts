// WebSocket connection management
let socket: WebSocket | null = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10; // Increased from 5 to 10
const RECONNECT_DELAY = 2000;
const PING_INTERVAL = 30000; // 30 seconds
let pingTimer: number | null = null;
const messageCallbacks: Set<(data: any) => void> = new Set();
const connectionStateCallbacks: Set<(isConnected: boolean) => void> = new Set();

export function connectWebSocket() {
  try {
    // Safety check - if already connected, don't reconnect
    if (socket) {
      if (socket.readyState === WebSocket.OPEN) return;
      if (socket.readyState === WebSocket.CONNECTING) return;
      
      // If socket exists but is closing/closed, clean it up
      try {
        socket.close();
      } catch (err) {
        console.warn("Failed to close existing socket:", err);
      }
    }
    
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    // Create new socket with error handling
    try {
      socket = new WebSocket(wsUrl);
    } catch (socketError) {
      console.error("Failed to create WebSocket:", socketError);
      // Notify subscribers that connection failed
      connectionStateCallbacks.forEach(callback => callback(false));
      return;
    }
    
    socket.onopen = () => {
      console.log("WebSocket connection established");
      reconnectAttempts = 0;
      connectionStateCallbacks.forEach(callback => callback(true));
      
      // Setup ping interval to keep connection alive
      if (pingTimer) {
        clearInterval(pingTimer);
      }
      
      pingTimer = window.setInterval(() => {
        if (socket && socket.readyState === WebSocket.OPEN) {
          try {
            // Send a ping message to keep the connection alive
            socket.send(JSON.stringify({ type: "ping", timestamp: Date.now() }));
          } catch (error) {
            console.error("Error sending ping:", error);
          }
        } else {
          // If socket is not open, clear the interval
          if (pingTimer) {
            clearInterval(pingTimer);
            pingTimer = null;
          }
        }
      }, PING_INTERVAL);
    };
    
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        messageCallbacks.forEach(callback => callback(data));
      } catch (error) {
        console.error("Failed to parse WebSocket message:", error);
      }
    };
    
    socket.onclose = (event) => {
      console.log(`WebSocket closed with code: ${event.code}, reason: ${event.reason}`);
      connectionStateCallbacks.forEach(callback => callback(false));
      
      // Don't attempt reconnection if explicitly closed by the application
      if (event.code === 1000) {
        console.log("WebSocket closed normally, not reconnecting");
        return;
      }
      
      if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttempts++;
        console.log(`Attempting to reconnect (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})...`);
        // Exponential backoff for reconnect attempts
        const delay = RECONNECT_DELAY * Math.pow(1.5, reconnectAttempts - 1);
        setTimeout(connectWebSocket, delay);
      } else {
        console.error("WebSocket connection closed. Maximum reconnection attempts reached.");
      }
    };
    
    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
      // Explicitly notify of disconnect state, rather than waiting for onclose
      // This helps with error recovery
      connectionStateCallbacks.forEach(callback => callback(false));
    };
  } catch (error) {
    console.error("Unexpected error in WebSocket connection:", error);
    connectionStateCallbacks.forEach(callback => callback(false));
  }
}

export function disconnectWebSocket() {
  // Clear the ping interval if it exists
  if (pingTimer) {
    clearInterval(pingTimer);
    pingTimer = null;
  }
  
  if (socket) {
    try {
      // Clean closure with normal code
      socket.close(1000, "User initiated disconnect");
    } catch (error) {
      console.warn("Error closing WebSocket:", error);
    } finally {
      socket = null;
      // Reset attempt counter so next connect will start fresh
      reconnectAttempts = 0;
    }
  }
}

export function sendWebSocketMessage(message: any) {
  try {
    if (!socket) {
      console.warn("WebSocket is not initialized, trying to reconnect...");
      connectWebSocket();
      return false;
    }
    
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
      return true;
    } else if (socket.readyState === WebSocket.CONNECTING) {
      console.warn("WebSocket is connecting, message not sent");
      return false;
    } else {
      console.warn("WebSocket is not open (state: " + socket.readyState + "), attempting to reconnect");
      connectWebSocket();
      return false;
    }
  } catch (error) {
    console.error("Error sending WebSocket message:", error);
    return false;
  }
}

export function subscribeToMessages(callback: (data: any) => void) {
  messageCallbacks.add(callback);
  return () => {
    messageCallbacks.delete(callback);
  };
}

export function subscribeToConnectionState(callback: (isConnected: boolean) => void) {
  connectionStateCallbacks.add(callback);
  // Initial state
  if (socket) {
    callback(socket.readyState === WebSocket.OPEN);
  } else {
    callback(false);
  }
  return () => {
    connectionStateCallbacks.delete(callback);
  };
}

export function isWebSocketConnected() {
  return socket && socket.readyState === WebSocket.OPEN;
}

// Add function to get the socket instance
export function getWebSocketInstance() {
  return socket;
}
