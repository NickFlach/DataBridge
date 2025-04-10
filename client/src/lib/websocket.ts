// WebSocket connection management
/**
 * Enhanced WebSocket management module with robust error handling and reconnection logic
 * 
 * This implementation follows best practices for WebSocket handling in browser environments:
 * - Exponential backoff for reconnection attempts
 * - Connection monitoring via heartbeats/pings
 * - Comprehensive error handling
 * - Clean connection teardown
 * - Event-based architecture
 */

let socket: WebSocket | null = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10; 
const RECONNECT_DELAY = 2000;
const PING_INTERVAL = 30000; // 30 seconds
let pingTimer: number | null = null;
// Timer to detect if we're getting timely pong responses
let pongTimer: number | null = null;
const PONG_TIMEOUT = 10000; // 10 seconds - if no pong received, consider connection dead
const messageCallbacks: Set<(data: any) => void> = new Set();
const connectionStateCallbacks: Set<(isConnected: boolean) => void> = new Set();

export function connectWebSocket() {
  try {
    // Clear any existing timers
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
    
    if (pongTimer) {
      clearTimeout(pongTimer);
      pongTimer = null;
    }
    
    // Safety check - if already connected, don't reconnect
    if (socket) {
      if (socket.readyState === WebSocket.OPEN) return;
      if (socket.readyState === WebSocket.CONNECTING) return;
      
      // If socket exists but is closing/closed, clean it up
      try {
        // Remove all existing event listeners to prevent memory leaks
        if (typeof socket.removeEventListener === 'function') {
          socket.removeEventListener('open', null as any);
          socket.removeEventListener('close', null as any);
          socket.removeEventListener('error', null as any);
          socket.removeEventListener('message', null as any);
        }
        socket.onopen = null;
        socket.onclose = null;
        socket.onerror = null;
        socket.onmessage = null;
        
        socket.close();
      } catch (err) {
        console.warn("Failed to clean up existing socket:", err);
      }
    }
    
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    // Create new socket with error handling
    try {
      socket = new WebSocket(wsUrl);
      
      // Set a timeout for connection establishment
      const connectionTimeout = setTimeout(() => {
        if (socket && socket.readyState === WebSocket.CONNECTING) {
          console.warn("WebSocket connection attempt timed out");
          try {
            socket.close();
          } catch (e) {
            console.error("Error closing timed out socket:", e);
          }
          connectionStateCallbacks.forEach(callback => callback(false));
          
          // Try to reconnect if we haven't exceeded the limit
          if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            reconnectAttempts++;
            const delay = RECONNECT_DELAY * Math.pow(1.5, reconnectAttempts - 1);
            setTimeout(connectWebSocket, delay);
          }
        }
      }, 10000); // 10 second timeout for connection
      
      socket.onopen = () => {
        clearTimeout(connectionTimeout);
        console.log("WebSocket connection established");
        reconnectAttempts = 0;
        connectionStateCallbacks.forEach(callback => callback(true));
        
        // Setup ping interval to keep connection alive
        pingTimer = window.setInterval(() => {
          if (socket && socket.readyState === WebSocket.OPEN) {
            try {
              // Send a ping message to keep the connection alive
              socket.send(JSON.stringify({ type: "ping", timestamp: Date.now() }));
              
              // Set up pong timeout - if we don't get a response within PONG_TIMEOUT,
              // consider the connection dead
              if (pongTimer) {
                clearTimeout(pongTimer);
              }
              
              pongTimer = window.setTimeout(() => {
                console.warn("Pong response not received, connection may be dead");
                if (socket) {
                  try {
                    socket.close(3000, "No pong response");
                  } catch (err) {
                    console.error("Error closing unresponsive socket:", err);
                  }
                }
                // Force a disconnect state
                connectionStateCallbacks.forEach(callback => callback(false));
                
                // Clear timers
                if (pingTimer) {
                  clearInterval(pingTimer);
                  pingTimer = null;
                }
                pongTimer = null;
                
                // Try to reconnect
                reconnectAttempts++;
                if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
                  const delay = RECONNECT_DELAY * Math.pow(1.5, reconnectAttempts - 1);
                  setTimeout(connectWebSocket, delay);
                }
              }, PONG_TIMEOUT);
            } catch (error) {
              console.error("Error sending ping:", error);
            }
          } else {
            // If socket is not open, clear the interval
            if (pingTimer) {
              clearInterval(pingTimer);
              pingTimer = null;
            }
            if (pongTimer) {
              clearTimeout(pongTimer);
              pongTimer = null;
            }
          }
        }, PING_INTERVAL);
      };
      
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          // If we get a pong response, clear the pong timer
          if (data.type === "pong" || data.type === "system") {
            if (pongTimer) {
              clearTimeout(pongTimer);
              pongTimer = null;
            }
          }
          
          // Notify all callbacks
          messageCallbacks.forEach(callback => {
            try {
              callback(data);
            } catch (callbackError) {
              console.error("Error in message callback:", callbackError);
            }
          });
        } catch (error) {
          console.error("Failed to parse WebSocket message:", error);
        }
      };
      
      socket.onclose = (event) => {
        clearTimeout(connectionTimeout);
        console.log(`WebSocket closed with code: ${event.code}, reason: ${event.reason}`);
        
        // Clean up timers
        if (pingTimer) {
          clearInterval(pingTimer);
          pingTimer = null;
        }
        if (pongTimer) {
          clearTimeout(pongTimer);
          pongTimer = null;
        }
        
        // Notify about disconnection
        connectionStateCallbacks.forEach(callback => {
          try {
            callback(false);
          } catch (callbackError) {
            console.error("Error in connection state callback:", callbackError);
          }
        });
        
        // Don't attempt reconnection if explicitly closed by the application
        if (event.code === 1000) {
          console.log("WebSocket closed normally, not reconnecting");
          reconnectAttempts = 0;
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
        connectionStateCallbacks.forEach(callback => {
          try {
            callback(false);
          } catch (callbackError) {
            console.error("Error in connection state callback:", callbackError);
          }
        });
      };
    } catch (socketError) {
      console.error("Failed to create WebSocket:", socketError);
      // Notify subscribers that connection failed
      connectionStateCallbacks.forEach(callback => callback(false));
      return;
    }
  } catch (error) {
    console.error("Unexpected error in WebSocket connection:", error);
    connectionStateCallbacks.forEach(callback => callback(false));
  }
}

export function disconnectWebSocket() {
  // Clean up all timers
  if (pingTimer) {
    clearInterval(pingTimer);
    pingTimer = null;
  }
  
  if (pongTimer) {
    clearTimeout(pongTimer);
    pongTimer = null;
  }
  
  if (socket) {
    try {
      // Remove all event listeners to prevent memory leaks
      if (typeof socket.removeEventListener === 'function') {
        socket.removeEventListener('open', null as any);
        socket.removeEventListener('close', null as any);
        socket.removeEventListener('error', null as any);
        socket.removeEventListener('message', null as any);
      }
      
      // Nullify event handlers
      socket.onopen = null;
      socket.onclose = null;
      socket.onerror = null;
      socket.onmessage = null;
      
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
  
  // Properly notify all callbacks about disconnection
  connectionStateCallbacks.forEach(callback => {
    try {
      callback(false);
    } catch (callbackError) {
      console.error("Error in connection state callback during disconnect:", callbackError);
    }
  });
}

/**
 * Send a message through the WebSocket connection
 * 
 * @param message - The message object to send
 * @param retryOptions - Options for retrying the send if it fails
 * @returns boolean indicating if the message was sent successfully
 */
export function sendWebSocketMessage(
  message: any, 
  retryOptions: { 
    maxRetries?: number; 
    retryDelay?: number;
    silent?: boolean;
  } = {}
) {
  const { 
    maxRetries = 3, 
    retryDelay = 500,
    silent = false 
  } = retryOptions;
  
  let currentRetry = 0;
  
  function attemptSend(): boolean {
    try {
      // Check if socket exists
      if (!socket) {
        if (!silent) console.warn("WebSocket is not initialized, trying to reconnect...");
        connectWebSocket();
        
        // Queue retry after delay if we haven't exceeded max retries
        if (currentRetry < maxRetries) {
          currentRetry++;
          setTimeout(() => attemptSend(), retryDelay);
        }
        return false;
      }
      
      // Check socket state
      if (socket.readyState === WebSocket.OPEN) {
        // Serialize and send message
        const messageStr = typeof message === 'string' 
          ? message 
          : JSON.stringify(message);
        
        socket.send(messageStr);
        return true;
      } else if (socket.readyState === WebSocket.CONNECTING) {
        // Socket is still connecting, retry after delay
        if (!silent) console.warn("WebSocket is connecting, message not sent");
        
        if (currentRetry < maxRetries) {
          currentRetry++;
          setTimeout(() => attemptSend(), retryDelay);
        }
        return false;
      } else {
        // Socket is closing or closed, attempt to reconnect
        if (!silent) console.warn("WebSocket is not open (state: " + socket.readyState + "), attempting to reconnect");
        connectWebSocket();
        
        if (currentRetry < maxRetries) {
          currentRetry++;
          setTimeout(() => attemptSend(), retryDelay);
        }
        return false;
      }
    } catch (error) {
      console.error("Error sending WebSocket message:", error);
      
      // Retry on error if we haven't exceeded max retries
      if (currentRetry < maxRetries) {
        currentRetry++;
        setTimeout(() => attemptSend(), retryDelay);
      }
      return false;
    }
  }
  
  return attemptSend();
}

/**
 * Subscribe to incoming WebSocket messages
 * 
 * @param callback - Function to be called when a message is received
 * @returns Function to unsubscribe from messages
 */
export function subscribeToMessages(callback: (data: any) => void) {
  if (typeof callback !== 'function') {
    console.error("Invalid callback provided to subscribeToMessages");
    return () => {};
  }
  
  try {
    messageCallbacks.add(callback);
    
    return () => {
      try {
        messageCallbacks.delete(callback);
      } catch (error) {
        console.error("Error unsubscribing from messages:", error);
      }
    };
  } catch (error) {
    console.error("Error subscribing to messages:", error);
    return () => {};
  }
}

/**
 * Subscribe to WebSocket connection state changes
 * 
 * @param callback - Function to be called when connection state changes
 * @returns Function to unsubscribe from connection state changes
 */
export function subscribeToConnectionState(callback: (isConnected: boolean) => void) {
  if (typeof callback !== 'function') {
    console.error("Invalid callback provided to subscribeToConnectionState");
    return () => {};
  }
  
  try {
    connectionStateCallbacks.add(callback);
    
    // Call with initial state
    try {
      if (socket) {
        callback(socket.readyState === WebSocket.OPEN);
      } else {
        callback(false);
      }
    } catch (callbackError) {
      console.error("Error in initial connection state callback:", callbackError);
    }
    
    return () => {
      try {
        connectionStateCallbacks.delete(callback);
      } catch (error) {
        console.error("Error unsubscribing from connection state:", error);
      }
    };
  } catch (error) {
    console.error("Error subscribing to connection state:", error);
    return () => {};
  }
}

/**
 * Check if the WebSocket is currently connected
 * 
 * @returns Boolean indicating if the WebSocket is connected
 */
export function isWebSocketConnected() {
  return !!(socket && socket.readyState === WebSocket.OPEN);
}

/**
 * Get the current WebSocket instance
 * Warning: This should only be used for testing or debugging
 * 
 * @returns The current WebSocket instance or null
 */
export function getWebSocketInstance() {
  return socket;
}

/**
 * Manually initiate a reconnection attempt
 * Useful for recovering from network changes
 * 
 * @returns void
 */
export function forceReconnect() {
  // First disconnect properly
  disconnectWebSocket();
  
  // Reset reconnect attempts to allow for a fresh start
  reconnectAttempts = 0;
  
  // Initiate a new connection
  setTimeout(() => {
    connectWebSocket();
  }, 500);
}
