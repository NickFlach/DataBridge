let socket: WebSocket | null = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY = 2000;
const messageCallbacks: Set<(data: any) => void> = new Set();
const connectionStateCallbacks: Set<(isConnected: boolean) => void> = new Set();

export function connectWebSocket() {
  if (socket && socket.readyState === WebSocket.OPEN) return;
  
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = `${protocol}//${window.location.host}/ws`;
  
  socket = new WebSocket(wsUrl);
  
  socket.onopen = () => {
    console.log("WebSocket connection established");
    reconnectAttempts = 0;
    connectionStateCallbacks.forEach(callback => callback(true));
  };
  
  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      messageCallbacks.forEach(callback => callback(data));
    } catch (error) {
      console.error("Failed to parse WebSocket message:", error);
    }
  };
  
  socket.onclose = () => {
    connectionStateCallbacks.forEach(callback => callback(false));
    
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      reconnectAttempts++;
      console.log(`WebSocket connection closed. Attempting to reconnect (${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})...`);
      setTimeout(connectWebSocket, RECONNECT_DELAY);
    } else {
      console.error("WebSocket connection closed. Maximum reconnection attempts reached.");
    }
  };
  
  socket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };
}

export function disconnectWebSocket() {
  if (socket) {
    socket.close();
    socket = null;
  }
}

export function sendWebSocketMessage(message: any) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
    return true;
  } else {
    console.error("WebSocket is not connected");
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
