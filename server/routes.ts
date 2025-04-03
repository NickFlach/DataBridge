import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { WebSocketServer, WebSocket } from "ws";
import { getSystemMetrics } from "./metrics";
import { z } from "zod";
import { User, insertTeamMemberSchema } from "@shared/schema";

// Extend Express Request type to include session and user
declare global {
  namespace Express {
    interface Request {
      session?: {
        userId?: number;
        destroy: (callback: (err?: any) => void) => void;
      };
      user?: User;
    }
  }
}

// Connected WebSocket clients
const clients = new Set<WebSocket>();

// Broadcast to all connected clients
function broadcast(data: any) {
  const message = JSON.stringify(data);
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// Periodically send metrics updates
function startMetricsUpdates() {
  setInterval(async () => {
    const metrics = await getSystemMetrics();
    broadcast({
      type: "metrics",
      data: metrics
    });
  }, 10000); // Every 10 seconds
}

// Simple authentication middleware
const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  // Check if user is authenticated
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  // Attach user to request
  const user = await storage.getUser(req.session.userId);
  if (!user) {
    return res.status(401).json({ message: "User not found" });
  }
  
  req.user = user;
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws) => {
    clients.add(ws);
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        // Handle different message types
        if (data.type === 'message') {
          // Re-broadcast message to all clients
          broadcast(data);
        }
      } catch (error) {
        console.error("Invalid WebSocket message:", error);
      }
    });
    
    ws.on('close', () => {
      clients.delete(ws);
    });
  });
  
  // Start the metrics update interval
  startMetricsUpdates();
  
  // Authentication routes
  app.post('/api/auth/login', async (req, res) => {
    try {
      const schema = z.object({
        accessCode: z.string().min(1)
      });
      
      const { accessCode } = schema.parse(req.body);
      
      // Check if access code is valid
      const user = await storage.getUserByAccessCode(accessCode);
      
      if (!user) {
        return res.status(401).json({ message: "Invalid access code" });
      }
      
      // Set user session
      if (!req.session) {
        return res.status(500).json({ message: "Session not available" });
      }
      
      req.session.userId = user.id;
      
      // Return user info (excluding sensitive data)
      res.json({
        id: user.id,
        username: user.username,
        role: user.role
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Authentication failed" });
    }
  });
  
  app.post('/api/auth/logout', (req, res) => {
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          return res.status(500).json({ message: "Failed to logout" });
        }
        res.json({ message: "Logged out successfully" });
      });
    } else {
      res.json({ message: "No active session" });
    }
  });
  
  app.get('/api/auth/check', authenticate, (req: Request, res: Response) => {
    if (!req.user) {
      return res.status(401).json({ message: "User not found" });
    }
    
    res.json({
      id: req.user.id,
      username: req.user.username,
      role: req.user.role
    });
  });
  
  // System metrics API
  app.get('/api/metrics', authenticate, async (req, res) => {
    try {
      const metrics = await getSystemMetrics();
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch system metrics" });
    }
  });
  
  // Team status API
  app.get('/api/team', authenticate, async (req, res) => {
    try {
      const teamMembers = await storage.getAllTeamMembers();
      res.json(teamMembers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch team status" });
    }
  });
  
  app.get('/api/team/:id', authenticate, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid team member ID" });
      }
      
      const teamMember = await storage.getTeamMember(id);
      if (!teamMember) {
        return res.status(404).json({ message: "Team member not found" });
      }
      
      res.json(teamMember);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch team member" });
    }
  });
  
  app.post('/api/team', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const schema = insertTeamMemberSchema.extend({
        username: z.string().min(1),
        accessCode: z.string().min(4)
      });
      
      const { username, accessCode, role, status, initials, color } = schema.parse(req.body);
      
      // First create the user
      const newUser = await storage.createUser({
        username,
        password: username, // Set default password same as username
        accessCode,
        role
      });
      
      // Then create the team member
      const newTeamMember = await storage.createTeamMember({
        userId: newUser.id,
        role,
        status: status || "offline",
        initials,
        color
      });
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Added new team member: ${username}`,
        isAlert: false
      });
      
      // Broadcast team update
      broadcast({
        type: "team",
        data: await storage.getAllTeamMembers()
      });
      
      res.status(201).json(newTeamMember);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to create team member" });
    }
  });
  
  app.patch('/api/team/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid team member ID" });
      }
      
      const teamMember = await storage.getTeamMember(id);
      if (!teamMember) {
        return res.status(404).json({ message: "Team member not found" });
      }
      
      const schema = z.object({
        role: z.string().optional(),
        status: z.string().optional(),
        initials: z.string().optional(),
        color: z.string().optional(),
        accessCode: z.string().optional()
      });
      
      const updates = schema.parse(req.body);
      
      // Update the team member
      const updatedTeamMember = await storage.updateTeamMember(id, {
        role: updates.role,
        status: updates.status,
        initials: updates.initials,
        color: updates.color
      });
      
      // If access code is updated, update the user as well
      if (updates.accessCode && teamMember?.userId) {
        const user = await storage.getUser(teamMember.userId);
        if (user) {
          await storage.createUser({
            ...user,
            accessCode: updates.accessCode
          });
        }
      }
      
      // Add operation log
      await storage.addOperationLog({
        operatorId: req.user.id,
        message: `Updated team member ID ${id}`,
        isAlert: false
      });
      
      // Broadcast team update
      broadcast({
        type: "team",
        data: await storage.getAllTeamMembers()
      });
      
      res.json(updatedTeamMember);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to update team member" });
    }
  });
  
  app.delete('/api/team/:id', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user || req.user.role !== "Administrator") {
        return res.status(403).json({ message: "Operation not permitted" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid team member ID" });
      }
      
      const teamMember = await storage.getTeamMember(id);
      if (!teamMember) {
        return res.status(404).json({ message: "Team member not found" });
      }
      
      // Delete the team member
      const success = await storage.deleteTeamMember(id);
      
      if (success) {
        // Add operation log
        await storage.addOperationLog({
          operatorId: req.user.id,
          message: `Removed team member ID ${id}`,
          isAlert: true
        });
        
        // Broadcast team update
        broadcast({
          type: "team",
          data: await storage.getAllTeamMembers()
        });
      }
      
      res.json({ success });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete team member" });
    }
  });
  
  // Operations log API
  app.get('/api/operations', authenticate, async (req, res) => {
    try {
      const operations = await storage.getOperationLogs();
      res.json(operations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch operation logs" });
    }
  });
  
  app.post('/api/operations', authenticate, async (req: Request, res: Response) => {
    try {
      // This should never happen since we have the authenticate middleware
      if (!req.user) {
        return res.status(401).json({ message: "User not found" });
      }
      
      const schema = z.object({
        message: z.string().min(1)
      });
      
      const { message } = schema.parse(req.body);
      
      const newOperation = await storage.addOperationLog({
        operatorId: req.user.id,
        message,
        isAlert: false
      });
      
      // Broadcast to all clients
      broadcast({
        type: "operation",
        data: newOperation
      });
      
      res.json(newOperation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to add operation log" });
    }
  });
  
  // Mission objectives API
  app.get('/api/objectives', authenticate, async (req, res) => {
    try {
      const objectives = await storage.getObjectives();
      res.json(objectives);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch objectives" });
    }
  });
  
  app.post('/api/objectives', authenticate, async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      const schema = z.object({
        description: z.string().min(1),
        priority: z.string(),
        assignedTo: z.string().min(1)
      });
      
      const validatedData = schema.parse(req.body);
      const objective = await storage.createObjective({
        ...validatedData,
        progress: 0 // New objectives start at 0% progress
      });
      
      // Broadcast to all connected clients
      broadcast({
        type: 'objective',
        data: await storage.getObjectives()
      });
      
      res.status(201).json(objective);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid objective data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create objective" });
    }
  });
  
  // Encrypted messages API
  app.get('/api/messages', authenticate, async (req, res) => {
    try {
      const messages = await storage.getMessages();
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });
  
  app.post('/api/messages', authenticate, async (req: Request, res: Response) => {
    try {
      // This should never happen since we have the authenticate middleware
      if (!req.user) {
        return res.status(401).json({ message: "User not found" });
      }
      
      const schema = z.object({
        content: z.string().min(1)
      });
      
      const { content } = schema.parse(req.body);
      
      const newMessage = await storage.addMessage({
        senderId: req.user.id,
        content,
        isClassified: content.includes("classified")
      });
      
      // Broadcast to all clients
      broadcast({
        type: "message",
        data: newMessage
      });
      
      res.json(newMessage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  return httpServer;
}
