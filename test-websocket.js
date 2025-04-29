/**
 * WebSocket Connection Test
 */

import WebSocket from 'ws';

// Connect to the WebSocket server
const url = 'ws://localhost:5000/ws';
console.log(`Attempting to connect to WebSocket server at ${url}`);

const ws = new WebSocket(url);

ws.on('open', function() {
  console.log('WebSocket connection established');
  
  // Send a test message
  const message = {
    type: 'ping',
    timestamp: Date.now()
  };
  
  ws.send(JSON.stringify(message));
  console.log('Sent test message:', message);
});

ws.on('message', function(data) {
  try {
    const message = JSON.parse(data);
    console.log('Received message:', message);
    
    // After receiving a message, close the connection
    setTimeout(() => {
      console.log('Closing connection...');
      ws.close();
    }, 1000);
  } catch (error) {
    console.error('Error parsing message:', error);
  }
});

ws.on('error', function(error) {
  console.error('WebSocket error:', error);
});

ws.on('close', function(code, reason) {
  console.log(`WebSocket connection closed: Code ${code}, Reason: ${reason || 'No reason provided'}`);
  process.exit(0);
});

// Timeout to close the connection if nothing happens
setTimeout(() => {
  console.log('Test timed out. Closing connection...');
  ws.close();
  process.exit(1);
}, 10000); // 10 seconds
