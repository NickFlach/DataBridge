// Mock websocket implementation for testing
import { vi } from 'vitest';

// Mock connection status
let isConnected = false;
const messageCallbacks: Set<(data: any) => void> = new Set();
const connectionStateCallbacks: Set<(isConnected: boolean) => void> = new Set();

// Unsubscribe function type
type UnsubscribeFn = () => void;

// Mock connect function
export const connectWebSocket = vi.fn().mockImplementation(() => {
  isConnected = true;
  connectionStateCallbacks.forEach(callback => callback(true));
});

// Mock disconnect function
export const disconnectWebSocket = vi.fn().mockImplementation(() => {
  isConnected = false;
  connectionStateCallbacks.forEach(callback => callback(false));
});

// Mock send message function
export const sendWebSocketMessage = vi.fn().mockImplementation((message: any) => {
  if (!isConnected) {
    return false;
  }
  messageCallbacks.forEach(callback => callback(message));
  return true;
});

// Mock subscribe to messages function
export const subscribeToMessages = vi.fn().mockImplementation((callback: (data: any) => void): UnsubscribeFn => {
  messageCallbacks.add(callback);
  
  // Return unsubscribe function
  const unsubscribe = () => {
    messageCallbacks.delete(callback);
  };
  
  return unsubscribe;
});

// Mock subscribe to connection state function
export const subscribeToConnectionState = vi.fn().mockImplementation((callback: (isConnected: boolean) => void): UnsubscribeFn => {
  connectionStateCallbacks.add(callback);
  callback(isConnected); // Initialize with current state
  
  // Return unsubscribe function
  const unsubscribe = () => {
    connectionStateCallbacks.delete(callback);
  };
  
  return unsubscribe;
});

// Mock check connection function
export const isWebSocketConnected = vi.fn().mockImplementation(() => {
  return isConnected;
});

// Function to reset the mock state (for testing)
export function resetMockWebSocket() {
  isConnected = false;
  messageCallbacks.clear();
  connectionStateCallbacks.clear();
  
  // Reset mock counters
  connectWebSocket.mockClear();
  disconnectWebSocket.mockClear();
  sendWebSocketMessage.mockClear();
  subscribeToMessages.mockClear();
  subscribeToConnectionState.mockClear();
  isWebSocketConnected.mockClear();
}

// Function to trigger a mock message (for testing)
export function triggerMockMessage(data: any) {
  messageCallbacks.forEach(callback => callback(data));
}