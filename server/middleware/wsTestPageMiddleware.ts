/**
 * WebSocket Test Page Middleware
 * 
 * This middleware serves a simple WebSocket test page for diagnostic purposes.
 */

import { Request, Response, NextFunction } from 'express';

export function wsTestPageMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.path === '/websocket-test.html' || req.path === '/ws-test') {
    res.setHeader('Content-Type', 'text/html');
    res.send(generateWebSocketTestPage());
  } else {
    next();
  }
}

/**
 * Generate the HTML for the WebSocket test page
 */
function generateWebSocketTestPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WebSocket Test</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }
    .connection-status {
      padding: 10px;
      margin-bottom: 20px;
      border-radius: 5px;
    }
    .connected {
      background-color: #d4edda;
      color: #155724;
      border: 1px solid #c3e6cb;
    }
    .disconnected {
      background-color: #f8d7da;
      color: #721c24;
      border: 1px solid #f5c6cb;
    }
    .button-group {
      margin-bottom: 20px;
    }
    button {
      padding: 8px 12px;
      margin-right: 10px;
      border-radius: 4px;
      cursor: pointer;
    }
    #message-input {
      padding: 8px;
      width: 70%;
      border-radius: 4px;
      border: 1px solid #ccc;
    }
    #messages {
      border: 1px solid #ccc;
      border-radius: 5px;
      padding: 10px;
      height: 300px;
      overflow-y: auto;
      background-color: #f8f9fa;
      margin-bottom: 20px;
    }
    .message {
      margin-bottom: 8px;
      padding: 8px;
      border-radius: 4px;
    }
    .received {
      background-color: #e2e3e5;
    }
    .sent {
      background-color: #d6d8db;
      text-align: right;
    }
    .system {
      background-color: #d1ecf1;
      color: #0c5460;
    }
  </style>
</head>
<body>
  <h1>WebSocket Test Page</h1>
  
  <div id="status" class="connection-status disconnected">
    Disconnected
  </div>
  
  <div class="button-group">
    <button id="connect-btn">Connect</button>
    <button id="disconnect-btn" disabled>Disconnect</button>
    <button id="auth-btn" disabled>Authenticate</button>
  </div>
  
  <div id="messages"></div>
  
  <div>
    <input type="text" id="message-input" placeholder="Type a message..." disabled>
    <button id="send-btn" disabled>Send</button>
    <button id="ping-btn" disabled>Send Ping</button>
  </div>
  
  <script>
    // Elements
    const statusEl = document.getElementById('status');
    const connectBtn = document.getElementById('connect-btn');
    const disconnectBtn = document.getElementById('disconnect-btn');
    const authBtn = document.getElementById('auth-btn');
    const messagesEl = document.getElementById('messages');
    const messageInput = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');
    const pingBtn = document.getElementById('ping-btn');
    
    // WebSocket
    let socket = null;
    let isAuthenticated = false;
    
    // Add message to the messages container
    function addMessage(text, type = 'system') {
      const messageEl = document.createElement('div');
      messageEl.classList.add('message', type);
      messageEl.textContent = text;
      messagesEl.appendChild(messageEl);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
    
    // Update UI based on connection status
    function updateUIState(connected) {
      statusEl.textContent = connected ? 'Connected' : 'Disconnected';
      statusEl.className = \`connection-status \${connected ? 'connected' : 'disconnected'}\`;
      
      connectBtn.disabled = connected;
      disconnectBtn.disabled = !connected;
      authBtn.disabled = !connected || isAuthenticated;
      messageInput.disabled = !connected;
      sendBtn.disabled = !connected;
      pingBtn.disabled = !connected;
    }
    
    // Connect to WebSocket
    function connect() {
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = \`\${protocol}//\${window.location.host}/ws\`;
        
        addMessage(\`Connecting to: \${wsUrl}\`);
        socket = new WebSocket(wsUrl);
        
        socket.onopen = () => {
          addMessage('WebSocket connection established');
          updateUIState(true);
        };
        
        socket.onclose = (event) => {
          addMessage(\`WebSocket connection closed: \${event.code} \${event.reason || 'No reason provided'}\`);
          updateUIState(false);
          isAuthenticated = false;
        };
        
        socket.onerror = (error) => {
          addMessage(\`WebSocket error: \${error}\`, 'system');
          console.error('WebSocket error:', error);
        };
        
        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            let messageText = JSON.stringify(data, null, 2);
            
            if (data.type === 'auth_response') {
              isAuthenticated = !!data.success;
              authBtn.disabled = isAuthenticated;
            }
            
            addMessage(messageText, 'received');
          } catch (error) {
            addMessage(\`Failed to parse message: \${event.data}\`, 'system');
            console.error('Error parsing message:', error);
          }
        };
      } catch (error) {
        addMessage(\`Failed to create WebSocket connection: \${error.message}\`, 'system');
        console.error('Failed to create WebSocket connection:', error);
      }
    }
    
    // Disconnect from WebSocket
    function disconnect() {
      if (socket) {
        socket.close(1000, 'User initiated disconnect');
        socket = null;
      }
    }
    
    // Send authentication message
    function authenticate() {
      if (socket && socket.readyState === WebSocket.OPEN) {
        const authMessage = {
          type: 'auth',
          timestamp: Date.now()
        };
        
        socket.send(JSON.stringify(authMessage));
        addMessage(JSON.stringify(authMessage, null, 2), 'sent');
      }
    }
    
    // Send a user message
    function sendMessage() {
      const message = messageInput.value.trim();
      if (message && socket && socket.readyState === WebSocket.OPEN) {
        const messageObj = {
          type: 'message',
          content: message,
          timestamp: Date.now()
        };
        
        socket.send(JSON.stringify(messageObj));
        addMessage(JSON.stringify(messageObj, null, 2), 'sent');
        messageInput.value = '';
      }
    }
    
    // Send a ping message
    function sendPing() {
      if (socket && socket.readyState === WebSocket.OPEN) {
        const pingMessage = {
          type: 'ping',
          timestamp: Date.now()
        };
        
        socket.send(JSON.stringify(pingMessage));
        addMessage(JSON.stringify(pingMessage, null, 2), 'sent');
      }
    }
    
    // Event listeners
    connectBtn.addEventListener('click', connect);
    disconnectBtn.addEventListener('click', disconnect);
    authBtn.addEventListener('click', authenticate);
    sendBtn.addEventListener('click', sendMessage);
    pingBtn.addEventListener('click', sendPing);
    
    messageInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        sendMessage();
      }
    });
    
    // Initial UI state
    updateUIState(false);
    addMessage('WebSocket Test Page Loaded', 'system');
  </script>
</body>
</html>`;
}
