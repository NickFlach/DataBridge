import { useState, useEffect } from 'react';
import { useWebSocket } from '@/context/WebSocketContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, RefreshCw, Loader2 } from 'lucide-react';

/**
 * WebSocketStatus component
 * Shows the current WebSocket connection status and provides controls to reconnect
 * This is a useful component to include in admin panels or debugging views
 */
export function WebSocketStatus() {
  const { 
    isConnected, 
    isAuthenticated, 
    connect, 
    disconnect, 
    authenticate,
    reconnect,
    lastMessage 
  } = useWebSocket();
  
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  
  // Handle authentication
  const handleAuthenticate = async () => {
    setIsAuthenticating(true);
    try {
      const success = await authenticate();
      // Authentication result is handled by the WebSocketContext through the lastMessage state
    } catch (error) {
      console.error("Authentication error:", error);
    } finally {
      setIsAuthenticating(false);
    }
  };
  
  // Automatic authentication on connection
  useEffect(() => {
    // If connected but not authenticated, authenticate automatically
    if (isConnected && !isAuthenticated && !isAuthenticating) {
      handleAuthenticate();
    }
  }, [isConnected, isAuthenticated, isAuthenticating]);
  
  return (
    <div className="flex flex-col gap-2 p-4 border rounded-lg">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">WebSocket Status</h3>
        <div className="flex items-center gap-2">
          {isConnected ? (
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              <CheckCircle className="w-3 h-3 mr-1" /> Connected
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
              <AlertTriangle className="w-3 h-3 mr-1" /> Disconnected
            </Badge>
          )}
          
          {isConnected && (
            isAuthenticated ? (
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                <CheckCircle className="w-3 h-3 mr-1" /> Authenticated
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                <AlertTriangle className="w-3 h-3 mr-1" /> Not Authenticated
              </Badge>
            )
          )}
        </div>
      </div>
      
      <div className="flex gap-2 mt-2">
        {!isConnected ? (
          <Button size="sm" onClick={connect} variant="outline">
            Connect
          </Button>
        ) : (
          <Button size="sm" onClick={disconnect} variant="outline">
            Disconnect
          </Button>
        )}
        
        <Button 
          size="sm" 
          onClick={reconnect} 
          variant="outline"
          disabled={!isConnected}
        >
          <RefreshCw className="w-4 h-4 mr-1" /> Reconnect
        </Button>
        
        <Button 
          size="sm" 
          onClick={handleAuthenticate} 
          variant="outline"
          disabled={!isConnected || isAuthenticating}
        >
          {isAuthenticating ? (
            <>
              <Loader2 className="w-4 h-4 mr-1 animate-spin" /> Authenticating...
            </>
          ) : (
            'Authenticate'
          )}
        </Button>
      </div>
      
      {lastMessage && (
        <div className="mt-2 p-2 bg-gray-50 rounded text-sm font-mono overflow-x-auto">
          <div className="font-semibold">Last Message:</div>
          <pre className="text-xs whitespace-pre-wrap break-all">
            {JSON.stringify(lastMessage, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}