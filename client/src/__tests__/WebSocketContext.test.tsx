import { render, screen, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WebSocketProvider, WebSocketContext } from '../context/WebSocketContext';
import React, { useContext, useEffect } from 'react';

// Mock the websocket module - needs to match the path in WebSocketContext.tsx imports
vi.mock('@/lib/websocket', () => {
  return import('../__mocks__/websocket');
});

// Import the mock functions to control behavior
import { connectWebSocket, disconnectWebSocket, triggerMockMessage, resetMockWebSocket } from '../__mocks__/websocket';

// Define types for our callbacks
type MessageCallback = (message: any) => void;
type SimpleCallback = () => void;

// Test component to access context
interface TestComponentProps {
  onConnect?: SimpleCallback;
  onDisconnect?: SimpleCallback;
  onMessageReceived?: MessageCallback;
  onSend?: SimpleCallback;
}

const TestComponent = ({ 
  onConnect = () => {}, 
  onDisconnect = () => {}, 
  onMessageReceived, 
  onSend = () => {} 
}: TestComponentProps) => {
  const { isConnected, connect, disconnect, sendMessage, lastMessage } = useContext(WebSocketContext);
  
  useEffect(() => {
    if (isConnected && onConnect) {
      onConnect();
    } else if (!isConnected && onDisconnect) {
      // Only call if defined and only after initial render
      onDisconnect();
    }
  }, [isConnected, onConnect, onDisconnect]);
  
  // Watch for message updates and call the callback when they change
  useEffect(() => {
    if (lastMessage && onMessageReceived) {
      // Call with shallow copy of the message to avoid any pass-by-reference issues
      const messageCopy = { ...lastMessage };
      onMessageReceived(messageCopy);
    }
  }, [lastMessage, onMessageReceived]);
  
  return (
    <div>
      <div data-testid="connection-status">
        {isConnected ? 'Connected' : 'Disconnected'}
      </div>
      <button onClick={() => connect()}>Connect</button>
      <button onClick={() => disconnect()}>Disconnect</button>
      <button onClick={() => {
        const sent = sendMessage({ type: 'test' });
        if (sent && onSend) onSend();
      }}>Send Message</button>
      {lastMessage && (
        <div data-testid="last-message">
          {JSON.stringify(lastMessage)}
        </div>
      )}
    </div>
  );
};

describe('WebSocketContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetMockWebSocket();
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
    await act(async () => {
      connectButton.click();
    });

    expect(connectMock).toHaveBeenCalled();
    expect(screen.getByTestId('connection-status')).toHaveTextContent('Connected');
  });

  it('should disconnect when disconnect is called', async () => {
    const disconnectMock = vi.fn();
    
    render(
      <WebSocketProvider>
        <TestComponent onDisconnect={disconnectMock} />
      </WebSocketProvider>
    );

    // First connect
    const connectButton = screen.getByRole('button', { name: 'Connect' });
    await act(async () => {
      connectButton.click();
    });

    // Wait for connect to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    // Then disconnect
    const disconnectButton = screen.getByRole('button', { name: 'Disconnect' });
    await act(async () => {
      disconnectButton.click();
    });

    expect(disconnectMock).toHaveBeenCalled();
    expect(screen.getByTestId('connection-status')).toHaveTextContent('Disconnected');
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
    await act(async () => {
      connectButton.click();
    });

    // Wait for connect to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    // Then send a message
    const sendButton = screen.getByRole('button', { name: 'Send Message' });
    await act(async () => {
      sendButton.click();
    });

    // Verify the send mock was called
    expect(sendMock).toHaveBeenCalled();
  });

  it('should receive messages through the context', async () => {
    const messageMock = vi.fn();
    
    render(
      <WebSocketProvider>
        <TestComponent onMessageReceived={messageMock} />
      </WebSocketProvider>
    );

    // First connect
    const connectButton = screen.getByRole('button', { name: 'Connect' });
    await act(async () => {
      connectButton.click();
    });

    // Wait for connect to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    // Simulate receiving a message
    await act(async () => {
      triggerMockMessage({ type: 'test', data: 'hello' });
    });

    // Wait for state to update
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    // Verify the message mock was called
    expect(messageMock).toHaveBeenCalledWith({ type: 'test', data: 'hello' });
  });
});