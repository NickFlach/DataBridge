import { render, screen, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WebSocketProvider, WebSocketContext } from '../context/WebSocketContext';
import React, { useContext, useEffect } from 'react';

// Mock WebSocket
class MockWebSocket {
  onopen: ((this: WebSocket, ev: Event) => any) | null = null;
  onclose: ((this: WebSocket, ev: CloseEvent) => any) | null = null;
  onmessage: ((this: WebSocket, ev: MessageEvent) => any) | null = null;
  onerror: ((this: WebSocket, ev: Event) => any) | null = null;
  readyState: number = WebSocket.CONNECTING;
  send: (data: string) => void = vi.fn();
  close: () => void = vi.fn().mockImplementation(() => {
    this.readyState = WebSocket.CLOSED;
    if (this.onclose) {
      this.onclose(new CloseEvent('close'));
    }
  });
  
  constructor() {
    setTimeout(() => {
      this.readyState = WebSocket.OPEN;
      if (this.onopen) {
        this.onopen(new Event('open'));
      }
    }, 0);
  }
}

// Mock the global WebSocket
global.WebSocket = MockWebSocket as any;

// Test component to access context
const TestComponent = ({ onConnect = () => {}, onSend = () => {} }) => {
  const { isConnected, connect, sendMessage } = useContext(WebSocketContext);
  
  useEffect(() => {
    if (isConnected) {
      onConnect();
    }
  }, [isConnected, onConnect]);
  
  return (
    <div>
      <div data-testid="connection-status">
        {isConnected ? 'Connected' : 'Disconnected'}
      </div>
      <button onClick={() => connect()}>Connect</button>
      <button onClick={() => sendMessage({ type: 'test' }) && onSend()}>Send Message</button>
    </div>
  );
};

describe('WebSocketContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should provide websocket context to children', () => {
    render(
      <WebSocketProvider>
        <TestComponent />
      </WebSocketProvider>
    );

    expect(screen.getByTestId('connection-status')).toHaveTextContent('Disconnected');
    expect(screen.getByRole('button', { name: 'Connect' })).toBeInTheDocument();
  });

  it('should connect to websocket when connect is called', async () => {
    const connectMock = vi.fn();
    
    render(
      <WebSocketProvider>
        <TestComponent onConnect={connectMock} />
      </WebSocketProvider>
    );

    const connectButton = screen.getByRole('button', { name: 'Connect' });
    act(() => {
      connectButton.click();
    });

    // Wait for the connection to be established
    await new Promise(resolve => setTimeout(resolve, 10));

    expect(connectMock).toHaveBeenCalled();
    expect(screen.getByTestId('connection-status')).toHaveTextContent('Connected');
  });

  it('should send messages when connected', async () => {
    const sendMock = vi.fn();
    
    render(
      <WebSocketProvider>
        <TestComponent onSend={sendMock} />
      </WebSocketProvider>
    );

    // First connect
    const connectButton = screen.getByRole('button', { name: 'Connect' });
    act(() => {
      connectButton.click();
    });

    // Wait for the connection to be established
    await new Promise(resolve => setTimeout(resolve, 10));

    // Then send a message
    const sendButton = screen.getByRole('button', { name: 'Send Message' });
    act(() => {
      sendButton.click();
    });

    expect(sendMock).toHaveBeenCalled();
  });
});