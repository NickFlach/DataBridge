// Global variables for WebSocket management
let socket: WebSocket | null = null;
let connectionStatusListeners: Array<(status: boolean) => void> = [];
let messageListeners: Array<(message: any) => void> = [];
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempts = 0;
const maxReconnectAttempts = 10;

// Initialize reconnection timer with exponential backoff
const getReconnectDelay = (attempt: number) => {
  // Exponential backoff with a minimum of 1s and max of 30s
  // Formula: min(30s, 1s * 2^attempt)
  return Math.min(30000, 1000 * Math.pow(2, attempt));
};

// Connect to WebSocket
export function connectWebSocket() {
  // If we already have a socket, don't connect again
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }
  
  try {
    // Clear any pending reconnect timeouts
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
      reconnectTimeout = null;
    }
    
    // Create new WebSocket connection - ensure we're using the full path to the server
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    // Use the '/ws' path which matches the server configuration in server/routes.ts
    const wsUrl = `${protocol}//${host}/ws`;
    
    console.log(`Connecting to WebSocket at ${wsUrl}`);
    socket = new WebSocket(wsUrl);
    
    // Set up connection event handlers
    socket.onopen = () => {
      console.log('WebSocket connection established');
      reconnectAttempts = 0; // Reset reconnect attempts on successful connection
      notifyConnectionStatus(true);
      
      // Start heartbeat ping to keep connection alive
      startHeartbeat();
    };
    
    socket.onclose = (event) => {
      console.log(`WebSocket connection closed: ${event.code}, ${event.reason}`);
      notifyConnectionStatus(false);
      
      // Handle different close codes
      if (event.code === 1006) {
        console.log("Abnormal closure - server might not be configured for this path");
      }
      
      // Don't attempt to reconnect if this was a normal closure or max attempts reached
      if (event.code !== 1000 && reconnectAttempts < maxReconnectAttempts) {
        scheduleReconnect();
      }
    };
    
    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
      // Connection errors are followed by onclose, so no need to handle reconnect here
    };
    
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        // Call all registered message listeners
        messageListeners.forEach(listener => {
          try {
            listener(data);
          } catch (error) {
            console.error('Error in message listener:', error);
          }
        });
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };
  } catch (error) {
    console.error('Failed to create WebSocket connection:', error);
    notifyConnectionStatus(false);
    // Schedule reconnect in case of immediate connection error
    scheduleReconnect();
  }
}

// Disconnect from WebSocket
export function disconnectWebSocket() {
  if (socket) {
    try {
      // Clear heartbeat interval
      stopHeartbeat();
      
      // Clear any pending reconnect timeouts
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = null;
      }
      
      // Only try to close if the socket is open
      if (socket.readyState === WebSocket.OPEN) {
        socket.close(1000, 'User initiated disconnect');
      }
    } catch (error) {
      console.error('Error disconnecting WebSocket:', error);
    } finally {
      socket = null;
      notifyConnectionStatus(false);
    }
  }
}

// Force an immediate reconnection
export function forceReconnect() {
  // Disconnect first
  disconnectWebSocket();
  
  // Reset reconnect attempts
  reconnectAttempts = 0;
  
  // Connect again
  connectWebSocket();
}

// Schedule WebSocket reconnection with exponential backoff
function scheduleReconnect() {
  // Clear any existing reconnect timeout
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
  }
  
  // Calculate delay based on reconnect attempts
  const delay = getReconnectDelay(reconnectAttempts);
  
  console.log(`Scheduling WebSocket reconnect in ${delay}ms (attempt ${reconnectAttempts + 1})`);
  
  // Schedule the reconnect
  reconnectTimeout = setTimeout(() => {
    reconnectAttempts++;
    connectWebSocket();
  }, delay);
}

// Send a message through WebSocket with retry options
export function sendWebSocketMessage(
  message: any,
  options: { maxRetries?: number; retryDelay?: number } = {}
): boolean {
  const { maxRetries = 0, retryDelay = 500 } = options;
  
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    console.error('Cannot send message: WebSocket is not connected');
    
    // If retry is enabled, attempt to reconnect and then retry sending
    if (maxRetries > 0) {
      console.log(`Will retry sending message in ${retryDelay}ms (${maxRetries} retries left)`);
      setTimeout(() => {
        // If socket is not connected, try to connect first
        if (!socket || socket.readyState !== WebSocket.OPEN) {
          connectWebSocket();
        }
        
        // Retry with one less retry
        sendWebSocketMessage(message, {
          maxRetries: maxRetries - 1,
          retryDelay: retryDelay * 2 // Exponential backoff
        });
      }, retryDelay);
    }
    
    return false;
  }
  
  try {
    // Send the message as JSON
    socket.send(JSON.stringify(message));
    return true;
  } catch (error) {
    console.error('Error sending WebSocket message:', error);
    
    // Retry if enabled
    if (maxRetries > 0) {
      console.log(`Will retry sending message in ${retryDelay}ms (${maxRetries} retries left)`);
      setTimeout(() => {
        sendWebSocketMessage(message, {
          maxRetries: maxRetries - 1,
          retryDelay: retryDelay * 2 // Exponential backoff
        });
      }, retryDelay);
    }
    
    return false;
  }
}

// Subscribe to WebSocket messages
export function subscribeToMessages(callback: (message: any) => void) {
  messageListeners.push(callback);
  return () => {
    // Return unsubscribe function
    messageListeners = messageListeners.filter(listener => listener !== callback);
  };
}

// Subscribe to WebSocket connection status changes
export function subscribeToConnectionState(callback: (isConnected: boolean) => void) {
  connectionStatusListeners.push(callback);
  
  // Immediately call with current status
  if (socket) {
    callback(socket.readyState === WebSocket.OPEN);
  } else {
    callback(false);
  }
  
  return () => {
    // Return unsubscribe function
    connectionStatusListeners = connectionStatusListeners.filter(listener => listener !== callback);
  };
}

// Notify all connection status listeners
function notifyConnectionStatus(isConnected: boolean) {
  connectionStatusListeners.forEach(listener => {
    try {
      listener(isConnected);
    } catch (error) {
      console.error('Error in connection status listener:', error);
    }
  });
}

// Get the WebSocket instance for direct access
export function getWebSocketInstance() {
  return socket;
}

// Heartbeat/ping implementation to keep connection alive
let heartbeatInterval: ReturnType<typeof setInterval> | null = null;
const HEARTBEAT_INTERVAL = 30000; // 30 seconds

function startHeartbeat() {
  // Clear any existing heartbeat
  stopHeartbeat();
  
  // Start new heartbeat
  heartbeatInterval = setInterval(() => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      // Send ping message
      try {
        socket.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
      } catch (error) {
        console.error('Error sending heartbeat ping:', error);
        // If there's an error sending the ping, the connection might be broken
        // Force a reconnect
        forceReconnect();
      }
    } else {
      // If socket is not open during heartbeat, stop interval
      stopHeartbeat();
    }
  }, HEARTBEAT_INTERVAL);
}

function stopHeartbeat() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
}

// Initialize WebSocket connection automatically when module is imported
connectWebSocket();