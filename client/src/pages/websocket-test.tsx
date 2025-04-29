import { useEffect, useState } from 'react';
import { useWebSocket } from '@/context/WebSocketContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function WebSocketTestPage() {
  const [message, setMessage] = useState('');
  const [logs, setLogs] = useState<string[]>([]);
  const { isConnected, isAuthenticated, authenticate, connect, disconnect, sendMessage, lastMessage, reconnect } = useWebSocket();

  // Log messages received from WebSocket
  useEffect(() => {
    if (lastMessage) {
      const logEntry = `[${new Date().toISOString()}] Received: ${JSON.stringify(lastMessage)}`;
      setLogs(prev => [logEntry, ...prev].slice(0, 100));
    }
  }, [lastMessage]);

  // Send message handler
  const handleSendMessage = () => {
    if (message.trim()) {
      // Add to logs
      const logEntry = `[${new Date().toISOString()}] Sending: ${message}`;
      setLogs(prev => [logEntry, ...prev]);

      // Send the message
      sendMessage({
        type: 'message',
        content: message,
        timestamp: new Date().toISOString()
      });

      // Clear the input
      setMessage('');
    }
  };

  // Send ping message
  const handleSendPing = () => {
    const logEntry = `[${new Date().toISOString()}] Sending ping`;
    setLogs(prev => [logEntry, ...prev]);
    
    sendMessage({
      type: 'ping',
      timestamp: Date.now()
    });
  };

  // Handle authentication
  const handleAuthenticate = async () => {
    const logEntry = `[${new Date().toISOString()}] Attempting authentication`;
    setLogs(prev => [logEntry, ...prev]);
    
    const result = await authenticate();
    
    const resultLogEntry = `[${new Date().toISOString()}] Authentication ${result ? 'successful' : 'failed'}`;
    setLogs(prev => [resultLogEntry, ...prev]);
  };

  return (
    <div className="container mx-auto py-6">
      <Card>
        <CardHeader>
          <CardTitle>WebSocket Test Page</CardTitle>
          <CardDescription>
            Test WebSocket connections and messaging
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 py-4">
            <div>
              <h3 className="text-lg font-medium mb-2">Connection Status</h3>
              <div className="flex items-center gap-2">
                <div 
                  className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}
                />
                <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
                
                {isConnected && (
                  <div className="ml-4 flex items-center gap-2">
                    <div 
                      className={`w-3 h-3 rounded-full ${isAuthenticated ? 'bg-green-500' : 'bg-yellow-500'}`}
                    />
                    <span>{isAuthenticated ? 'Authenticated' : 'Not Authenticated'}</span>
                  </div>
                )}
              </div>
              
              <div className="flex mt-4 gap-2">
                <Button onClick={connect} disabled={isConnected} variant="outline">
                  Connect
                </Button>
                <Button onClick={disconnect} disabled={!isConnected} variant="outline">
                  Disconnect
                </Button>
                <Button onClick={reconnect} variant="outline">
                  Force Reconnect
                </Button>
                <Button 
                  onClick={handleAuthenticate} 
                  disabled={!isConnected || isAuthenticated}
                  variant="outline"
                >
                  Authenticate
                </Button>
              </div>
            </div>
            
            <div className="mt-4">
              <h3 className="text-lg font-medium mb-2">Send Message</h3>
              <div className="flex gap-2">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type a message..."
                  disabled={!isConnected}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                />
                <Button onClick={handleSendMessage} disabled={!isConnected || !message.trim()}>
                  Send
                </Button>
                <Button onClick={handleSendPing} disabled={!isConnected} variant="outline">
                  Send Ping
                </Button>
              </div>
            </div>
            
            <div className="mt-4">
              <h3 className="text-lg font-medium mb-2">Message Log</h3>
              <div className="h-[400px] overflow-y-auto border rounded-md p-4 bg-muted">
                {logs.length === 0 ? (
                  <p className="text-muted-foreground">No messages yet</p>
                ) : (
                  logs.map((log, index) => (
                    <div key={index} className="text-sm font-mono mb-1">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <div className="text-sm text-muted-foreground">
            WebSocket URL: {typeof window !== 'undefined' ? 
              `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws` : 
              'N/A'}
          </div>
          <Button variant="ghost" onClick={() => setLogs([])}>Clear Logs</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
