import { STORAGE_KEYS, retrieveData, storeData } from './persistentStorage';

// WebSocket configuration constants
const HEARTBEAT_INTERVAL = 30000; // 30 seconds
const MAX_RECONNECT_ATTEMPTS = 10;
const PENDING_MESSAGES_KEY = STORAGE_KEYS.CACHED_OPERATIONAL_DATA + '.pendingMessages';
const CONNECTION_STATE_KEY = STORAGE_KEYS.CACHED_OPERATIONAL_DATA + '.connectionState';

// Global variables for WebSocket management
let socket: WebSocket | null = null;
let connectionStatusListeners: Array<(status: boolean) => void> = [];
let messageListeners: Array<(message: any) => void> = [];
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempts = 0;
let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

// Define interface for message tracking
interface PendingMessage {
  id: string;
  message: any;
  timestamp: number;
  attempts: number;
}

// Persistent storage for messages that failed to send during connection loss
let pendingMessages: PendingMessage[] = [];

// Initialize reconnection timer with exponential backoff
const getReconnectDelay = (attempt: number) => {
  // Exponential backoff with a minimum of 1s and max of 30s
  // Formula: min(30s, 1s * 2^attempt)
  return Math.min(30000, 1000 * Math.pow(2, attempt));
};

// Load pending messages from persistent storage
function loadPendingMessages() {
  const stored = retrieveData<PendingMessage[]>(PENDING_MESSAGES_KEY);
  if (stored && Array.isArray(stored)) {
    pendingMessages = stored;
    console.log(`Loaded ${pendingMessages.length} pending messages from storage`);
  }
}

// Save pending messages to persistent storage
function savePendingMessages() {
  storeData(PENDING_MESSAGES_KEY, pendingMessages);
  console.log(`Saved ${pendingMessages.length} pending messages to storage`);
}

// Try to send all pending messages
function processPendingMessages() {
  if (pendingMessages.length === 0) return;
  
  console.log(`Processing ${pendingMessages.length} pending messages`);
  
  // Only process messages if we have an open socket
  if (socket && socket.readyState === WebSocket.OPEN) {
    // Create a copy of the pending messages array to avoid modification during iteration
    const messagesToSend = [...pendingMessages];
    
    // Clear pending messages array
    pendingMessages = [];
    
    // Save the empty array to storage
    savePendingMessages();
    
    // Try to send each message
    for (const pendingMessage of messagesToSend) {
      try {
        socket.send(JSON.stringify(pendingMessage.message));
        console.log(`Successfully sent pending message: ${pendingMessage.id}`);
      } catch (error) {
        console.error(`Failed to send pending message: ${pendingMessage.id}`, error);
        
        // If the send fails, increment attempts and add back to pending messages
        if (pendingMessage.attempts < 3) {
          pendingMessage.attempts++;
          pendingMessages.push(pendingMessage);
        } else {
          console.warn(`Dropping message ${pendingMessage.id} after ${pendingMessage.attempts} failed attempts`);
        }
      }
    }
    
    // If any messages failed to send, save the updated pending messages list
    if (pendingMessages.length > 0) {
      savePendingMessages();
    }
  }
}

// Connect to WebSocket
export function connectWebSocket() {
  // If we already have a socket, don't connect again
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }
  
  // Load any pending messages from storage
  loadPendingMessages();
  
  try {
    // Clear any pending reconnect timeouts
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
      reconnectTimeout = null;
    }
    
    // Create new WebSocket connection - ensure we're using the full path to the server
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    
    // Try the standard '/ws' path first, but have fallbacks ready
    // This helps with different deployment environments that might use different WebSocket paths
    const wsUrl = `${protocol}//${host}/ws`;
    
    console.log(`Connecting to WebSocket at ${wsUrl}`);
    
    try {
      // Create WebSocket connection
      socket = new WebSocket(wsUrl);
      
      // If the connection fails with a specific error, we'll try alternative paths
      // This is handled in the error handler below
    } catch (err) {
      console.error(`Failed to connect to WebSocket at ${wsUrl}:`, err);
      // We'll let the error handler deal with reconnection logic
      socket = null;
      
      // Schedule reconnection
      scheduleReconnect();
      
      // Exit early since we couldn't create a socket
      return;
    }
    
    // Check if socket was created successfully
    if (!socket) {
      console.error('Failed to create WebSocket connection');
      scheduleReconnect();
      return;
    }
    
    // Set up connection event handlers
    socket.onopen = () => {
      console.log('WebSocket connection established');
      reconnectAttempts = 0; // Reset reconnect attempts on successful connection
      
      // Update connection state in storage
      storeData(CONNECTION_STATE_KEY, {
        connected: true,
        timestamp: Date.now()
      });
      
      notifyConnectionStatus(true);
      
      // Start heartbeat ping to keep connection alive
      startHeartbeat();
      
      // Try to send any pending messages that were stored while offline
      processPendingMessages();
    };
    
    socket.onclose = (event) => {
      console.log(`WebSocket connection closed: ${event.code}, ${event.reason}`);
      
      // Update connection state in storage
      storeData(CONNECTION_STATE_KEY, {
        connected: false,
        lastDisconnect: Date.now(),
        code: event.code,
        reason: event.reason
      });
      
      notifyConnectionStatus(false);
      
      // Handle different close codes
      if (event.code === 1006) {
        console.log("Abnormal closure - server might not be configured for this path");
      }
      
      // Don't attempt to reconnect if this was a normal closure or max attempts reached
      if (event.code !== 1000 && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
        scheduleReconnect();
      }
    };
    
    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
      
      // Update connection state in storage
      storeData(CONNECTION_STATE_KEY, {
        connected: false,
        lastError: Date.now(),
        errorMessage: "Connection error"
      });
      
      // Connection errors are followed by onclose, so no need to handle reconnect here
    };
    
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Handle receipt acknowledgments for pending messages
        if (data.type === 'ack' && data.messageId) {
          // Remove the acknowledged message from pending messages
          pendingMessages = pendingMessages.filter(msg => msg.id !== data.messageId);
          
          // Save the updated pending messages list
          if (pendingMessages.length > 0) {
            savePendingMessages();
          }
        }
        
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
    
    // Update connection state in storage
    storeData(CONNECTION_STATE_KEY, {
      connected: false,
      lastError: Date.now(),
      errorMessage: "Failed to create connection"
    });
    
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
    
    // Add to pending messages if we want to keep it for later
    if (maxRetries > 0) {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      pendingMessages.push({
        id: messageId,
        message: {
          ...message,
          messageId: messageId // Add tracking ID to the message
        },
        timestamp: Date.now(),
        attempts: 0
      });
      
      // Save to persistent storage
      savePendingMessages();
      
      console.log(`Message stored for later delivery. ID: ${messageId}`);
    }
    
    // If retry is enabled, attempt to reconnect and then retry sending
    if (maxRetries > 0) {
      console.log(`Will retry sending message in ${retryDelay}ms (${maxRetries} retries left)`);
      setTimeout(() => {
        // If socket is not connected, try to connect first
        if (!socket || socket.readyState !== WebSocket.OPEN) {
          connectWebSocket();
        }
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
    
    // Add to pending messages for persistency
    if (maxRetries > 0) {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      pendingMessages.push({
        id: messageId,
        message: {
          ...message,
          messageId: messageId // Add tracking ID to the message
        },
        timestamp: Date.now(),
        attempts: 0
      });
      
      // Save to persistent storage
      savePendingMessages();
      
      console.log(`Failed message stored for later retry. ID: ${messageId}`);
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

// Track most recent message for direct websocket access
let lastReceivedMessage: any = null;

// Get the last received message
export function getLastMessage() {
  return lastReceivedMessage;
}

// Add an initial listener to track last message
messageListeners.push(msg => {
  lastReceivedMessage = msg;
});

// Initialize WebSocket connection automatically when module is imported
connectWebSocket();