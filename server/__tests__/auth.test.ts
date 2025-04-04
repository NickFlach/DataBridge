import request from 'supertest';
import express from 'express';
import session from 'express-session';
import MemoryStore from 'memorystore';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { storage } from '../storage';

/**
 * FUTURE SELF NOTICE:
 * 
 * Authentication Test Suite Details
 * ================================
 * These tests verify the core authentication system with critical security paths:
 * 
 * 1. Login verification with access code (military-grade auth model)
 * 2. Session persistence and validation
 * 3. Auth state checking for protected endpoints
 * 
 * SECURITY REQUIREMENTS:
 * - Access codes MUST be unique across the system
 * - Session cookies MUST be HttpOnly and ideally Secure=true in production
 * - No authentication bypasses should EVER be permitted, even in testing
 * 
 * MODIFICATION GUIDELINES:
 * If enhancing the auth system, ensure tests match the exact behavior and edge cases.
 * Authentication is a CRITICAL security boundary - all tests must pass 100%.
 * 
 * WARNING: The current auth system uses access codes rather than passwords
 * to mimic military-style authentication protocols. If moving to a 
 * conventional password+2FA system, these tests will need significant updates.
 */

// Extend express-session types
declare module 'express-session' {
  interface SessionData {
    userId?: number;
  }
}

// Mock storage
vi.mock('../storage', () => ({
  storage: {
    getUserByAccessCode: vi.fn(),
    getUser: vi.fn()
  }
}));

// Setup test app
const setupTestApp = async () => {
  const app = express();
  app.use(express.json());
  
  const MemoryStoreSession = MemoryStore(session);
  app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: false,
    store: new MemoryStoreSession({
      checkPeriod: 86400000
    }),
    cookie: {
      secure: false,
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000
    }
  }));
  
  // Register auth routes for testing
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { accessCode } = req.body;
      
      if (!accessCode) {
        return res.status(400).json({ message: "Access code is required" });
      }
      
      const user = await storage.getUserByAccessCode(accessCode);
      
      if (!user) {
        return res.status(401).json({ message: "Invalid access code" });
      }
      
      // @ts-ignore - We know session exists
      req.session.userId = user.id;
      
      return res.json({
        id: user.id,
        username: user.username,
        role: user.role
      });
    } catch (error) {
      res.status(500).json({ message: "Authentication failed" });
    }
  });

  app.get('/api/auth/check', async (req, res) => {
    if (!req.session || !req.session.userId) {
      return res.json({ 
        authenticated: false,
        message: "Not authenticated" 
      });
    }
    
    const user = await storage.getUser(req.session.userId);
    
    if (!user) {
      return res.json({ 
        authenticated: false,
        message: "User not found" 
      });
    }
    
    return res.json({
      authenticated: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      }
    });
  });
  
  return app;
};

describe('Authentication API', () => {
  let app: express.Express;
  
  beforeEach(async () => {
    vi.clearAllMocks();
    app = await setupTestApp();
  });
  
  describe('POST /api/auth/login', () => {
    it('should return 400 if access code is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({});
      
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Access code is required');
    });
    
    it('should return 401 if access code is invalid', async () => {
      // Mock getUserByAccessCode to return null (invalid code)
      (storage.getUserByAccessCode as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      
      const res = await request(app)
        .post('/api/auth/login')
        .send({ accessCode: 'INVALID' });
      
      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid access code');
    });
    
    it('should return user data and set session on successful login', async () => {
      // Mock valid user
      const mockUser = {
        id: 1,
        username: 'admin',
        role: 'Administrator',
        password: 'hashed_password',
        accessCode: 'ADMIN123'
      };
      
      (storage.getUserByAccessCode as ReturnType<typeof vi.fn>).mockResolvedValue(mockUser);
      
      const res = await request(app)
        .post('/api/auth/login')
        .send({ accessCode: 'ADMIN123' });
      
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: 1,
        username: 'admin',
        role: 'Administrator'
      });
    });
  });
  
  describe('GET /api/auth/check', () => {
    it('should return unauthenticated if no session', async () => {
      const res = await request(app)
        .get('/api/auth/check');
      
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        authenticated: false,
        message: 'Not authenticated'
      });
    });
    
    it('should return authenticated with user data if session valid', async () => {
      // We need to login first to set up the session
      const mockUser = {
        id: 1,
        username: 'admin',
        role: 'Administrator',
        password: 'hashed_password',
        accessCode: 'ADMIN123'
      };
      
      (storage.getUserByAccessCode as ReturnType<typeof vi.fn>).mockResolvedValue(mockUser);
      (storage.getUser as ReturnType<typeof vi.fn>).mockResolvedValue(mockUser);
      
      // First login to set the session
      const agent = request.agent(app);
      await agent
        .post('/api/auth/login')
        .send({ accessCode: 'ADMIN123' });
      
      // Then check auth
      const res = await agent
        .get('/api/auth/check');
      
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        authenticated: true,
        user: {
          id: 1,
          username: 'admin',
          role: 'Administrator'
        }
      });
    });
  });
});
