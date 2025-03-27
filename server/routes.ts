import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage, type IStorage } from "./storage";
import { WebSocketServer } from "ws";
import { WebSocket } from "ws";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Create WebSocket server
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  // Store connected clients
  const clients = new Set<WebSocket>();
  
  // WebSocket connection handler
  wss.on('connection', (ws) => {
    clients.add(ws);
    
    // Send initial system metrics
    const initialMetrics = {
      type: 'METRICS_UPDATE',
      metrics: {
        cpu: 72,
        memory: 54,
        apiResponse: 157,
        network: 99.98
      }
    };
    ws.send(JSON.stringify(initialMetrics));
    
    // Handle incoming messages
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'COMMAND':
            // Process command and broadcast response to feed
            const commandResponse = await storage.processCommand(data.command);
            const feedItem = {
              type: 'FEED_UPDATE',
              item: commandResponse
            };
            broadcast(JSON.stringify(feedItem));
            break;
            
          case 'ACTION':
            // Process action on a feed item
            const actionResult = await storage.processAction(data.actionId, data.feedItemId);
            if (actionResult) {
              broadcast(JSON.stringify({
                type: 'FEED_UPDATE',
                item: actionResult
              }));
            }
            break;
            
          default:
            console.log('Unknown message type:', data.type);
        }
      } catch (e) {
        console.error('Error processing WebSocket message:', e);
      }
    });
    
    // Handle disconnection
    ws.on('close', () => {
      clients.delete(ws);
    });
    
    // Simulate periodic system metric updates
    const metricsInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        const metrics = {
          type: 'METRICS_UPDATE',
          metrics: {
            cpu: Math.floor(60 + Math.random() * 30), // 60-90%
            memory: Math.floor(40 + Math.random() * 40), // 40-80%
            apiResponse: Math.floor(100 + Math.random() * 100), // 100-200ms
            network: (99.8 + Math.random() * 0.2).toFixed(2) // 99.8-100%
          }
        };
        ws.send(JSON.stringify(metrics));
      } else {
        clearInterval(metricsInterval);
      }
    }, 10000); // Every 10 seconds
    
    // Simulate periodic feed updates
    const feedInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        const newFeedItem = storage.generateRandomFeedItem();
        const message = {
          type: 'FEED_UPDATE',
          item: newFeedItem
        };
        ws.send(JSON.stringify(message));
      } else {
        clearInterval(feedInterval);
      }
    }, 45000); // Every 45 seconds
    
    // Cleanup intervals on disconnect
    ws.on('close', () => {
      clearInterval(metricsInterval);
      clearInterval(feedInterval);
    });
  });
  
  // Broadcast to all connected clients
  function broadcast(message: string) {
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }
  
  // API Routes
  
  // Operations Feed
  app.get('/api/ops/feed', async (req, res) => {
    const feedItems = await storage.getFeedItems();
    res.json(feedItems);
  });
  
  // System Metrics
  app.get('/api/system/metrics', (req, res) => {
    const metrics = {
      cpu: 72,
      memory: 54,
      apiResponse: 157,
      network: 99.98
    };
    res.json(metrics);
  });
  
  // Team Status
  app.get('/api/team/status', async (req, res) => {
    const teamMembers = await storage.getTeamMembers();
    res.json(teamMembers);
  });
  
  // Mission Objectives
  app.get('/api/mission/objectives', async (req, res) => {
    const objectives = await storage.getMissionObjectives();
    res.json(objectives);
  });
  
  app.post('/api/mission/objectives', async (req, res) => {
    const newObjective = await storage.createMissionObjective(req.body);
    
    // Broadcast update to all clients
    broadcast(JSON.stringify({
      type: 'OBJECTIVE_UPDATE',
      objective: newObjective
    }));
    
    res.status(201).json(newObjective);
  });
  
  // Situational Map
  app.get('/api/situational-map', async (req, res) => {
    const mapData = await storage.getSituationalMap();
    res.json(mapData);
  });
  
  // Encrypted Comms
  app.get('/api/comms/messages', async (req, res) => {
    const messages = await storage.getMessages();
    res.json(messages);
  });
  
  app.post('/api/comms/messages', async (req, res) => {
    const { content, encrypted } = req.body;
    const newMessage = await storage.createMessage(content, encrypted);
    
    // Broadcast new message to all clients
    broadcast(JSON.stringify({
      type: 'NEW_MESSAGE',
      message: newMessage
    }));
    
    res.status(201).json(newMessage);
  });
  
  // Classified Mode Access
  app.post('/api/classified/access', (req, res) => {
    const { accessCode } = req.body;
    
    // Simple validation - in real app would use more secure method
    if (accessCode === '123456') {
      res.status(200).json({ success: true, message: 'Access granted' });
    } else {
      res.status(403).json({ success: false, message: 'Access denied' });
    }
  });
  
  return httpServer;
}
