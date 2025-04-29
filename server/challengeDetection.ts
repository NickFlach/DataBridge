/**
 * Challenge-Based Detection Module
 * 
 * This module provides dynamic challenges to help distinguish between humans and bots
 * and to detect sophisticated attackers even when they use techniques to mask their identity.
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db } from './db';
import { sql } from 'drizzle-orm';
import { SecurityMonitorService } from './securityMonitorService';

// Types of challenges that can be issued
export enum ChallengeType {
  CAPTCHA = 'captcha',
  HONEYPOT = 'honeypot',
  TIMING = 'timing',
  JAVASCRIPT = 'javascript',
  CANVAS = 'canvas',
  PUZZLE = 'puzzle',
  BEHAVIORAL = 'behavioral'
}

// Status of a challenge
export enum ChallengeStatus {
  PENDING = 'pending',
  PASSED = 'passed',
  FAILED = 'failed',
  EXPIRED = 'expired'
}

// Challenge data structure
interface Challenge {
  id?: number;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  type: ChallengeType;
  token: string;
  data?: any;
  status: ChallengeStatus;
  createdAt: string;
  expiresAt: string;
  completedAt?: string;
  attemptCount: number;
  maxAttempts: number;
}

// Map of active challenges by token
const activeChallenges = new Map<string, Challenge>();

/**
 * Generate a new challenge for a session
 */
export async function generateChallenge(
  req: Request,
  type: ChallengeType = ChallengeType.JAVASCRIPT
): Promise<Challenge> {
  const sessionId = req.session?.id || 'unknown';
  const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';
  
  // Generate a unique token for this challenge
  const token = crypto.randomBytes(32).toString('hex');
  
  // Set challenge expiration time (5 minutes)
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
  
  // Generate challenge-specific data
  const data = generateChallengeData(type);
  
  // Create the challenge
  const challenge: Challenge = {
    sessionId,
    ipAddress,
    userAgent,
    type,
    token,
    data,
    status: ChallengeStatus.PENDING,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    attemptCount: 0,
    maxAttempts: 3
  };
  
  // Store in active challenges map
  activeChallenges.set(token, challenge);
  
  // Also persist to database
  await storeChallenge(challenge);
  
  return challenge;
}

/**
 * Generate data for a specific type of challenge
 */
function generateChallengeData(type: ChallengeType): any {
  switch (type) {
    case ChallengeType.CAPTCHA:
      // In a real implementation, this would integrate with a CAPTCHA service
      return { captchaId: crypto.randomBytes(8).toString('hex') };
    
    case ChallengeType.HONEYPOT:
      // Create a random field name for the honeypot
      return { fieldName: `field_${crypto.randomBytes(4).toString('hex')}` };
    
    case ChallengeType.TIMING:
      // Generate timing challenge parameters
      return { 
        minDelay: 2000, // milliseconds
        maxDelay: 10000,
        expectedDelay: 4000
      };
    
    case ChallengeType.JAVASCRIPT:
      // Generate a simple JavaScript challenge
      const a = Math.floor(Math.random() * 100);
      const b = Math.floor(Math.random() * 100);
      const operation = ['+', '-', '*'][Math.floor(Math.random() * 3)];
      let result;
      
      switch (operation) {
        case '+':
          result = a + b;
          break;
        case '-':
          result = a - b;
          break;
        case '*':
          result = a * b;
          break;
      }
      
      return {
        challenge: `Calculate: ${a} ${operation} ${b}`,
        expected: result.toString()
      };
    
    case ChallengeType.CANVAS:
      // Generate parameters for a canvas drawing challenge
      return {
        shapes: [
          { type: 'rect', x: 10, y: 10, width: 50, height: 50, color: '#FF0000' },
          { type: 'circle', x: 80, y: 30, radius: 20, color: '#0000FF' }
        ],
        canvasWidth: 150,
        canvasHeight: 100
      };
    
    case ChallengeType.PUZZLE:
      // Generate a simple puzzle
      return {
        puzzleType: 'reorder',
        items: ['apple', 'banana', 'cherry', 'date'].sort(() => Math.random() - 0.5),
        correctOrder: ['apple', 'banana', 'cherry', 'date']
      };
    
    case ChallengeType.BEHAVIORAL:
      // Behavioral challenge tracks mouse movements
      return {
        requiredPoints: 10,
        requiredDistance: 500
      };
    
    default:
      return {};
  }
}

/**
 * Store a challenge in the database
 */
async function storeChallenge(challenge: Challenge): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO security_challenges (
        session_id,
        ip_address,
        user_agent,
        type,
        token,
        data,
        status,
        created_at,
        expires_at,
        attempt_count,
        max_attempts
      ) VALUES (
        ${challenge.sessionId},
        ${challenge.ipAddress},
        ${challenge.userAgent},
        ${challenge.type},
        ${challenge.token},
        ${JSON.stringify(challenge.data)},
        ${challenge.status},
        ${challenge.createdAt},
        ${challenge.expiresAt},
        ${challenge.attemptCount},
        ${challenge.maxAttempts}
      )
    `);
  } catch (error) {
    console.error('Error storing challenge:', error);
  }
}

/**
 * Update a challenge's status in the database
 */
async function updateChallengeStatus(
  token: string,
  status: ChallengeStatus,
  attemptCount: number
): Promise<void> {
  try {
    const completedAt = status !== ChallengeStatus.PENDING ? new Date().toISOString() : null;
    
    await db.execute(sql`
      UPDATE security_challenges
      SET status = ${status},
          completed_at = ${completedAt},
          attempt_count = ${attemptCount}
      WHERE token = ${token}
    `);
  } catch (error) {
    console.error('Error updating challenge status:', error);
  }
}

/**
 * Verify a challenge response
 */
export async function verifyChallengeResponse(
  token: string,
  response: any
): Promise<boolean> {
  // Get the challenge from the active challenges map
  const challenge = activeChallenges.get(token);
  
  if (!challenge) {
    // Check the database if it's not in memory
    const result = await db.execute(sql`
      SELECT * FROM security_challenges
      WHERE token = ${token}
    `);
    
    if (result.rows && result.rows.length > 0) {
      const dbChallenge = result.rows[0];
      if (dbChallenge.status !== 'pending') {
        return false; // Challenge already completed or expired
      }
      
      // Reconstruct the challenge from DB
      const data = typeof dbChallenge.data === 'string' ? 
        JSON.parse(dbChallenge.data) : 
        dbChallenge.data;
      
      // Add back to active challenges
      activeChallenges.set(token, {
        id: dbChallenge.id,
        sessionId: dbChallenge.session_id,
        ipAddress: dbChallenge.ip_address,
        userAgent: dbChallenge.user_agent,
        type: dbChallenge.type,
        token,
        data,
        status: dbChallenge.status,
        createdAt: dbChallenge.created_at,
        expiresAt: dbChallenge.expires_at,
        completedAt: dbChallenge.completed_at,
        attemptCount: dbChallenge.attempt_count,
        maxAttempts: dbChallenge.max_attempts
      });
    } else {
      return false; // Challenge not found
    }
  }
  
  // Check if challenge is expired
  if (new Date(challenge.expiresAt) < new Date()) {
    challenge.status = ChallengeStatus.EXPIRED;
    await updateChallengeStatus(token, ChallengeStatus.EXPIRED, challenge.attemptCount);
    activeChallenges.delete(token);
    return false;
  }
  
  // Increment attempt count
  challenge.attemptCount++;
  
  // Check if max attempts exceeded
  if (challenge.attemptCount > challenge.maxAttempts) {
    challenge.status = ChallengeStatus.FAILED;
    await updateChallengeStatus(token, ChallengeStatus.FAILED, challenge.attemptCount);
    activeChallenges.delete(token);
    return false;
  }
  
  // Verify based on challenge type
  let passed = false;
  switch (challenge.type) {
    case ChallengeType.CAPTCHA:
      // In a real implementation, this would verify with the CAPTCHA service
      passed = response.captchaToken && response.captchaToken.length > 10;
      break;
    
    case ChallengeType.HONEYPOT:
      // For honeypot fields, the response should be empty
      passed = !response[challenge.data.fieldName];
      break;
    
    case ChallengeType.TIMING:
      // Verify timing: A bot would typically respond too quickly
      const responseTime = new Date().getTime() - new Date(challenge.createdAt).getTime();
      passed = responseTime >= challenge.data.minDelay && responseTime <= challenge.data.maxDelay;
      break;
    
    case ChallengeType.JAVASCRIPT:
      // Verify the calculated result
      passed = response.answer === challenge.data.expected;
      break;
    
    case ChallengeType.CANVAS:
      // Verify the canvas challenge
      // In a real implementation, would compare image data
      passed = !!response.canvasData;
      break;
    
    case ChallengeType.PUZZLE:
      // Verify the puzzle solution
      if (challenge.data.puzzleType === 'reorder') {
        const correctOrder = challenge.data.correctOrder.join(',');
        const responseOrder = response.order.join(',');
        passed = correctOrder === responseOrder;
      }
      break;
    
    case ChallengeType.BEHAVIORAL:
      // Verify behavioral challenge (e.g., mouse movements)
      // Check if enough mouse movement data points were collected
      passed = response.points && 
               response.points.length >= challenge.data.requiredPoints && 
               response.distance >= challenge.data.requiredDistance;
      break;
    
    default:
      passed = false;
  }
  
  // Update challenge status
  challenge.status = passed ? ChallengeStatus.PASSED : ChallengeStatus.FAILED;
  await updateChallengeStatus(
    token, 
    challenge.status, 
    challenge.attemptCount
  );
  
  // If failed, record as a security threat
  if (!passed && challenge.attemptCount >= challenge.maxAttempts) {
    await SecurityMonitorService.recordSecurityThreat({
      ipAddress: challenge.ipAddress,
      userAgent: challenge.userAgent,
      timestamp: new Date().toISOString(),
      threatType: 'CHALLENGE_FAILURE',
      confidence: 0.8,
      details: `Failed ${challenge.type} challenge after ${challenge.attemptCount} attempts`,
      recommendations: [
        'Consider implementing stricter access controls for this IP',
        'Monitor for other suspicious activities from this session'
      ],
      metadata: {
        challengeType: challenge.type,
        sessionId: challenge.sessionId,
        attemptCount: challenge.attemptCount
      }
    });
  }
  
  // Remove from active challenges if passed or failed
  if (challenge.status !== ChallengeStatus.PENDING) {
    activeChallenges.delete(token);
  }
  
  return passed;
}

/**
 * Check if a request needs a challenge
 */
export function needsChallenge(req: Request): boolean {
  // 1. Check if request is already authenticated
  if (req.session?.userId) {
    return false; // No challenge needed for authenticated users
  }
  
  // 2. Check if request has recently passed a challenge
  if (req.session?.challengePassed && 
      new Date().getTime() - req.session.challengePassedAt < 30 * 60 * 1000) {
    return false; // Challenge passed within last 30 minutes
  }
  
  // 3. Check risk factors
  const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || '';
  
  // Check for suspicious user agents
  if (!userAgent || 
      userAgent.includes('curl') || 
      userAgent.includes('python') || 
      userAgent.includes('wget')) {
    return true; // Suspicious user agent
  }
  
  // 4. Check for high-value operations
  const highValuePaths = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/payments',
    '/api/user',
    '/api/admin'
  ];
  
  if (highValuePaths.some(path => req.path.includes(path))) {
    return true; // High-value operation
  }
  
  // 5. Random sampling (challenge 5% of requests)
  if (Math.random() < 0.05) {
    return true;
  }
  
  return false;
}

/**
 * Challenge middleware - injects challenges when needed
 */
export function challengeMiddleware(req: Request, res: Response, next: NextFunction) {
  // Skip for certain paths (e.g., static assets, challenge verification endpoint)
  if (req.path.startsWith('/static') || 
      req.path === '/api/security/verify-challenge') {
    return next();
  }
  
  if (needsChallenge(req)) {
    // Determine challenge type based on context
    let challengeType = ChallengeType.JAVASCRIPT; // Default
    
    if (req.path.includes('/auth/login')) {
      challengeType = ChallengeType.CAPTCHA;
    } else if (req.method === 'POST' || req.method === 'PUT') {
      challengeType = ChallengeType.HONEYPOT;
    }
    
    // Generate the appropriate challenge
    generateChallenge(req, challengeType)
      .then(challenge => {
        // Instead of preventing the original request, we'll inject the challenge
        // into the response headers and let the client middleware handle it
        res.set('X-Security-Challenge', 'required');
        res.set('X-Challenge-Token', challenge.token);
        res.set('X-Challenge-Type', challenge.type);
        
        // For API requests, send challenge as JSON
        if (req.headers['accept']?.includes('application/json')) {
          return res.status(403).json({
            error: 'Challenge required',
            challengeToken: challenge.token,
            challengeType: challenge.type,
            challengeData: challenge.data
          });
        }
        
        // For HTML requests, redirect to challenge page
        return res.redirect(`/security/challenge?token=${challenge.token}&redirect=${encodeURIComponent(req.originalUrl)}`);
      })
      .catch(error => {
        console.error('Error generating challenge:', error);
        next(); // Proceed anyway if challenge generation fails
      });
  } else {
    next();
  }
}

/**
 * Create necessary database tables for challenge-based detection
 */
export async function createChallengeDetectionTables(): Promise<void> {
  try {
    // Create security_challenges table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS security_challenges (
        id SERIAL PRIMARY KEY,
        session_id TEXT NOT NULL,
        ip_address TEXT NOT NULL,
        user_agent TEXT NOT NULL,
        type TEXT NOT NULL,
        token TEXT NOT NULL UNIQUE,
        data JSONB,
        status TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        completed_at TIMESTAMP WITH TIME ZONE,
        attempt_count INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 3)
    `);
    
    console.log('Challenge detection tables created or verified');
  } catch (error) {
    console.error('Error creating challenge detection tables:', error);
  }
}

/**
 * Generate client-side code to handle challenges
 */
export function generateChallengeClientCode(): string {
  return `
    (function() {
      // Challenge handling code
      window.SecurityChallenges = {
        handleChallenge: function(challenge) {
          const type = challenge.challengeType;
          const token = challenge.challengeToken;
          const data = challenge.challengeData;
          
          switch (type) {
            case 'captcha':
              return this.handleCaptchaChallenge(token, data);
            case 'honeypot':
              return this.handleHoneypotChallenge(token, data);
            case 'timing':
              return this.handleTimingChallenge(token, data);
            case 'javascript':
              return this.handleJavascriptChallenge(token, data);
            case 'canvas':
              return this.handleCanvasChallenge(token, data);
            case 'puzzle':
              return this.handlePuzzleChallenge(token, data);
            case 'behavioral':
              return this.handleBehavioralChallenge(token, data);
            default:
              console.error('Unknown challenge type:', type);
              return Promise.reject('Unknown challenge type');
          }
        },
        
        // Handle a CAPTCHA challenge
        handleCaptchaChallenge: function(token, data) {
          return new Promise((resolve, reject) => {
            // Create a modal to display the CAPTCHA
            const modal = document.createElement('div');
            modal.style.position = 'fixed';
            modal.style.top = '0';
            modal.style.left = '0';
            modal.style.width = '100%';
            modal.style.height = '100%';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
            modal.style.display = 'flex';
            modal.style.justifyContent = 'center';
            modal.style.alignItems = 'center';
            modal.style.zIndex = '9999';
            
            const container = document.createElement('div');
            container.style.backgroundColor = 'white';
            container.style.padding = '20px';
            container.style.borderRadius = '5px';
            container.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.2)';
            container.style.maxWidth = '400px';
            container.style.width = '100%';
            container.style.textAlign = 'center';
            
            const title = document.createElement('h2');
            title.textContent = 'Security Check';
            container.appendChild(title);
            
            const description = document.createElement('p');
            description.textContent = 'Please complete the CAPTCHA to continue.';
            container.appendChild(description);
            
            // In a real implementation, this would render an actual CAPTCHA widget
            const captchaInput = document.createElement('input');
            captchaInput.type = 'text';
            captchaInput.placeholder = 'Enter CAPTCHA';
            captchaInput.style.width = '100%';
            captchaInput.style.padding = '10px';
            captchaInput.style.marginBottom = '10px';
            container.appendChild(captchaInput);
            
            const submitButton = document.createElement('button');
            submitButton.textContent = 'Submit';
            submitButton.style.padding = '10px 20px';
            submitButton.style.backgroundColor = '#4CAF50';
            submitButton.style.color = 'white';
            submitButton.style.border = 'none';
            submitButton.style.borderRadius = '5px';
            submitButton.style.cursor = 'pointer';
            container.appendChild(submitButton);
            
            submitButton.addEventListener('click', () => {
              const captchaValue = captchaInput.value;
              
              if (!captchaValue) {
                alert('Please enter the CAPTCHA');
                return;
              }
              
              this.verifyChallenge(token, { captchaToken: captchaValue })
                .then(result => {
                  document.body.removeChild(modal);
                  resolve(result);
                })
                .catch(error => {
                  alert('CAPTCHA verification failed. Please try again.');
                  reject(error);
                });
            });
            
            modal.appendChild(container);
            document.body.appendChild(modal);
          });
        },
        
        // Handle a honeypot challenge
        handleHoneypotChallenge: function(token, data) {
          // For honeypot, we automatically submit an empty value for the honeypot field
          return this.verifyChallenge(token, { [data.fieldName]: '' });
        },
        
        // Handle a timing challenge
        handleTimingChallenge: function(token, data) {
          return new Promise((resolve, reject) => {
            setTimeout(() => {
              this.verifyChallenge(token, { completed: true })
                .then(resolve)
                .catch(reject);
            }, data.expectedDelay);
          });
        },
        
        // Handle a JavaScript challenge
        handleJavascriptChallenge: function(token, data) {
          return new Promise((resolve, reject) => {
            const modal = document.createElement('div');
            modal.style.position = 'fixed';
            modal.style.top = '0';
            modal.style.left = '0';
            modal.style.width = '100%';
            modal.style.height = '100%';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
            modal.style.display = 'flex';
            modal.style.justifyContent = 'center';
            modal.style.alignItems = 'center';
            modal.style.zIndex = '9999';
            
            const container = document.createElement('div');
            container.style.backgroundColor = 'white';
            container.style.padding = '20px';
            container.style.borderRadius = '5px';
            container.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.2)';
            container.style.maxWidth = '400px';
            container.style.width = '100%';
            container.style.textAlign = 'center';
            
            const title = document.createElement('h2');
            title.textContent = 'Security Check';
            container.appendChild(title);
            
            const description = document.createElement('p');
            description.textContent = data.challenge;
            container.appendChild(description);
            
            const input = document.createElement('input');
            input.type = 'text';
            input.placeholder = 'Your answer';
            input.style.width = '100%';
            input.style.padding = '10px';
            input.style.marginBottom = '10px';
            container.appendChild(input);
            
            const submitButton = document.createElement('button');
            submitButton.textContent = 'Submit';
            submitButton.style.padding = '10px 20px';
            submitButton.style.backgroundColor = '#4CAF50';
            submitButton.style.color = 'white';
            submitButton.style.border = 'none';
            submitButton.style.borderRadius = '5px';
            submitButton.style.cursor = 'pointer';
            container.appendChild(submitButton);
            
            submitButton.addEventListener('click', () => {
              const answer = input.value;
              
              if (!answer) {
                alert('Please enter your answer');
                return;
              }
              
              this.verifyChallenge(token, { answer })
                .then(result => {
                  document.body.removeChild(modal);
                  resolve(result);
                })
                .catch(error => {
                  alert('Verification failed. Please try again.');
                  reject(error);
                });
            });
            
            modal.appendChild(container);
            document.body.appendChild(modal);
          });
        },
        
        // Handle a canvas challenge
        handleCanvasChallenge: function(token, data) {
          return new Promise((resolve, reject) => {
            const modal = document.createElement('div');
            modal.style.position = 'fixed';
            modal.style.top = '0';
            modal.style.left = '0';
            modal.style.width = '100%';
            modal.style.height = '100%';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
            modal.style.display = 'flex';
            modal.style.justifyContent = 'center';
            modal.style.alignItems = 'center';
            modal.style.zIndex = '9999';
            
            const container = document.createElement('div');
            container.style.backgroundColor = 'white';
            container.style.padding = '20px';
            container.style.borderRadius = '5px';
            container.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.2)';
            container.style.maxWidth = '400px';
            container.style.width = '100%';
            container.style.textAlign = 'center';
            
            const title = document.createElement('h2');
            title.textContent = 'Security Check';
            container.appendChild(title);
            
            const description = document.createElement('p');
            description.textContent = 'Please click the blue circle to continue.';
            container.appendChild(description);
            
            const canvas = document.createElement('canvas');
            canvas.width = data.canvasWidth;
            canvas.height = data.canvasHeight;
            canvas.style.border = '1px solid #000';
            canvas.style.marginBottom = '10px';
            container.appendChild(canvas);
            
            const ctx = canvas.getContext('2d');
            
            // Draw the shapes
            data.shapes.forEach(shape => {
              ctx.fillStyle = shape.color;
              
              if (shape.type === 'rect') {
                ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
              } else if (shape.type === 'circle') {
                ctx.beginPath();
                ctx.arc(shape.x, shape.y, shape.radius, 0, Math.PI * 2);
                ctx.fill();
              }
            });
            
            // Find the blue circle for click detection
            const blueCircle = data.shapes.find(shape => 
              shape.type === 'circle' && shape.color === '#0000FF');
            
            canvas.addEventListener('click', event => {
              const rect = canvas.getBoundingClientRect();
              const x = event.clientX - rect.left;
              const y = event.clientY - rect.top;
              
              // Check if click is inside the blue circle
              const dx = x - blueCircle.x;
              const dy = y - blueCircle.y;
              const distance = Math.sqrt(dx * dx + dy * dy);
              
              if (distance <= blueCircle.radius) {
                // Get canvas data for verification
                const canvasData = canvas.toDataURL();
                
                this.verifyChallenge(token, { canvasData })
                  .then(result => {
                    document.body.removeChild(modal);
                    resolve(result);
                  })
                  .catch(error => {
                    alert('Verification failed. Please try again.');
                    reject(error);
                  });
              }
            });
            
            modal.appendChild(container);
            document.body.appendChild(modal);
          });
        },
        
        // Handle a puzzle challenge
        handlePuzzleChallenge: function(token, data) {
          return new Promise((resolve, reject) => {
            const modal = document.createElement('div');
            modal.style.position = 'fixed';
            modal.style.top = '0';
            modal.style.left = '0';
            modal.style.width = '100%';
            modal.style.height = '100%';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
            modal.style.display = 'flex';
            modal.style.justifyContent = 'center';
            modal.style.alignItems = 'center';
            modal.style.zIndex = '9999';
            
            const container = document.createElement('div');
            container.style.backgroundColor = 'white';
            container.style.padding = '20px';
            container.style.borderRadius = '5px';
            container.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.2)';
            container.style.maxWidth = '400px';
            container.style.width = '100%';
            container.style.textAlign = 'center';
            
            const title = document.createElement('h2');
            title.textContent = 'Security Check';
            container.appendChild(title);
            
            const description = document.createElement('p');
            description.textContent = 'Please arrange the items in alphabetical order.';
            container.appendChild(description);
            
            // Create sortable list
            const list = document.createElement('ul');
            list.style.listStyle = 'none';
            list.style.padding = '0';
            list.style.marginBottom = '20px';
            
            // Current order of items
            const items = [...data.items];
            
            // Render the items
            function renderItems() {
              list.innerHTML = '';
              items.forEach((item, index) => {
                const li = document.createElement('li');
                li.textContent = item;
                li.style.padding = '10px';
                li.style.margin = '5px 0';
                li.style.backgroundColor = '#f0f0f0';
                li.style.cursor = 'move';
                li.dataset.index = index;
                
                // Add move up/down buttons
                if (index > 0) {
                  const upButton = document.createElement('button');
                  upButton.textContent = '↑';
                  upButton.style.marginLeft = '10px';
                  upButton.addEventListener('click', () => {
                    const temp = items[index];
                    items[index] = items[index - 1];
                    items[index - 1] = temp;
                    renderItems();
                  });
                  li.appendChild(upButton);
                }
                
                if (index < items.length - 1) {
                  const downButton = document.createElement('button');
                  downButton.textContent = '↓';
                  downButton.style.marginLeft = '10px';
                  downButton.addEventListener('click', () => {
                    const temp = items[index];
                    items[index] = items[index + 1];
                    items[index + 1] = temp;
                    renderItems();
                  });
                  li.appendChild(downButton);
                }
                
                list.appendChild(li);
              });
            }
            
            renderItems();
            container.appendChild(list);
            
            const submitButton = document.createElement('button');
            submitButton.textContent = 'Submit';
            submitButton.style.padding = '10px 20px';
            submitButton.style.backgroundColor = '#4CAF50';
            submitButton.style.color = 'white';
            submitButton.style.border = 'none';
            submitButton.style.borderRadius = '5px';
            submitButton.style.cursor = 'pointer';
            container.appendChild(submitButton);
            
            submitButton.addEventListener('click', () => {
              this.verifyChallenge(token, { order: items })
                .then(result => {
                  document.body.removeChild(modal);
                  resolve(result);
                })
                .catch(error => {
                  alert('Verification failed. Please try again.');
                  reject(error);
                });
            });
            
            modal.appendChild(container);
            document.body.appendChild(modal);
          });
        },
        
        // Handle a behavioral challenge
        handleBehavioralChallenge: function(token, data) {
          return new Promise((resolve, reject) => {
            const modal = document.createElement('div');
            modal.style.position = 'fixed';
            modal.style.top = '0';
            modal.style.left = '0';
            modal.style.width = '100%';
            modal.style.height = '100%';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
            modal.style.display = 'flex';
            modal.style.justifyContent = 'center';
            modal.style.alignItems = 'center';
            modal.style.zIndex = '9999';
            
            const container = document.createElement('div');
            container.style.backgroundColor = 'white';
            container.style.padding = '20px';
            container.style.borderRadius = '5px';
            container.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.2)';
            container.style.maxWidth = '400px';
            container.style.width = '100%';
            container.style.height = '300px';
            container.style.textAlign = 'center';
            container.style.position = 'relative';
            
            const title = document.createElement('h2');
            title.textContent = 'Security Check';
            container.appendChild(title);
            
            const description = document.createElement('p');
            description.textContent = 'Please move your mouse around the box below.';
            container.appendChild(description);
            
            const box = document.createElement('div');
            box.style.width = '100%';
            box.style.height = '200px';
            box.style.backgroundColor = '#f0f0f0';
            box.style.marginBottom = '10px';
            box.style.position = 'relative';
            container.appendChild(box);
            
            const points = [];
            let totalDistance = 0;
            let lastX = null;
            let lastY = null;
            
            // Track mouse movements
            box.addEventListener('mousemove', event => {
              const rect = box.getBoundingClientRect();
              const x = event.clientX - rect.left;
              const y = event.clientY - rect.top;
              
              points.push({ x, y, timestamp: Date.now() });
              
              // Calculate distance
              if (lastX !== null && lastY !== null) {
                const dx = x - lastX;
                const dy = y - lastY;
                totalDistance += Math.sqrt(dx * dx + dy * dy);
              }
              
              lastX = x;
              lastY = y;
              
              // Show visual feedback
              const dot = document.createElement('div');
              dot.style.position = 'absolute';
              dot.style.left = `${x}px`;
              dot.style.top = `${y}px`;
              dot.style.width = '5px';
              dot.style.height = '5px';
              dot.style.borderRadius = '50%';
              dot.style.backgroundColor = 'blue';
              dot.style.opacity = '0.5';
              box.appendChild(dot);
              
              // Remove dot after a delay
              setTimeout(() => {
                box.removeChild(dot);
              }, 2000);
              
              // Check if we've collected enough data
              if (points.length >= data.requiredPoints && totalDistance >= data.requiredDistance) {
                // Enable submit button
                submitButton.disabled = false;
                submitButton.style.opacity = '1';
                submitButton.style.cursor = 'pointer';
                progress.style.width = '100%';
              } else {
                // Update progress bar
                const pointsProgress = Math.min(1, points.length / data.requiredPoints);
                const distanceProgress = Math.min(1, totalDistance / data.requiredDistance);
                const totalProgress = (pointsProgress + distanceProgress) / 2;
                progress.style.width = `${totalProgress * 100}%`;
              }
            });
            
            // Add progress bar
            const progressContainer = document.createElement('div');
            progressContainer.style.width = '100%';
            progressContainer.style.height = '10px';
            progressContainer.style.backgroundColor = '#ddd';
            progressContainer.style.borderRadius = '5px';
            progressContainer.style.overflow = 'hidden';
            progressContainer.style.marginBottom = '10px';
            container.appendChild(progressContainer);
            
            const progress = document.createElement('div');
            progress.style.width = '0%';
            progress.style.height = '100%';
            progress.style.backgroundColor = '#4CAF50';
            progress.style.transition = 'width 0.3s';
            progressContainer.appendChild(progress);
            
            const submitButton = document.createElement('button');
            submitButton.textContent = 'Submit';
            submitButton.style.padding = '10px 20px';
            submitButton.style.backgroundColor = '#4CAF50';
            submitButton.style.color = 'white';
            submitButton.style.border = 'none';
            submitButton.style.borderRadius = '5px';
            submitButton.style.opacity = '0.5';
            submitButton.style.cursor = 'not-allowed';
            submitButton.disabled = true;
            container.appendChild(submitButton);
            
            submitButton.addEventListener('click', () => {
              if (submitButton.disabled) return;
              
              this.verifyChallenge(token, { 
                points: points, 
                distance: totalDistance 
              })
                .then(result => {
                  document.body.removeChild(modal);
                  resolve(result);
                })
                .catch(error => {
                  alert('Verification failed. Please try again.');
                  reject(error);
                });
            });
            
            modal.appendChild(container);
            document.body.appendChild(modal);
          });
        },
        
        // Verify a challenge response with the server
        verifyChallenge: function(token, response) {
          return fetch('/api/security/verify-challenge', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
            },
            body: JSON.stringify({
              token: token,
              response: response
            }),
            credentials: 'include'
          })
          .then(res => res.json())
          .then(data => {
            if (!data.success) {
              throw new Error(data.message || 'Challenge verification failed');
            }
            return data;
          });
        }
      };
      
      // Set up XHR and fetch interceptors to handle challenge responses
      const originalFetch = window.fetch;
      window.fetch = function(input, init) {
        return originalFetch(input, init).then(response => {
          if (response.headers.get('X-Security-Challenge') === 'required') {
            const token = response.headers.get('X-Challenge-Token');
            const type = response.headers.get('X-Challenge-Type');
            
            // Parse the response to get challenge data
            return response.json().then(data => {
              // Handle the challenge
              return window.SecurityChallenges.handleChallenge({
                challengeToken: token,
                challengeType: type,
                challengeData: data.challengeData
              })
              .then(() => {
                // Retry the original request
                return originalFetch(input, init);
              });
            });
          }
          
          return response;
        });
      };
      
      // Also set up XMLHttpRequest interceptor
      const originalOpen = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function(method, url) {
        const xhr = this;
        const originalOnReadyStateChange = xhr.onreadystatechange;
        
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4) {
            const challengeRequired = xhr.getResponseHeader('X-Security-Challenge') === 'required';
            
            if (challengeRequired) {
              const token = xhr.getResponseHeader('X-Challenge-Token');
              const type = xhr.getResponseHeader('X-Challenge-Type');
              
              try {
                const data = JSON.parse(xhr.responseText);
                
                // Handle the challenge
                window.SecurityChallenges.handleChallenge({
                  challengeToken: token,
                  challengeType: type,
                  challengeData: data.challengeData
                })
                .then(() => {
                  // Retry the original request
                  const newXhr = new XMLHttpRequest();
                  newXhr.open(method, url, true);
                  
                  // Copy headers
                  for (const header in xhr.requestHeaders) {
                    newXhr.setRequestHeader(header, xhr.requestHeaders[header]);
                  }
                  
                  newXhr.onreadystatechange = originalOnReadyStateChange;
                  newXhr.send(xhr.requestBody);
                });
                
                return;
              } catch (e) {
                console.error('Error handling challenge response:', e);
              }
            }
          }
          
          if (originalOnReadyStateChange) {
            originalOnReadyStateChange.apply(xhr, arguments);
          }
        };
        
        xhr.requestHeaders = {};
        xhr.requestBody = null;
        
        const originalSetRequestHeader = xhr.setRequestHeader;
        xhr.setRequestHeader = function(header, value) {
          xhr.requestHeaders[header] = value;
          originalSetRequestHeader.call(xhr, header, value);
        };
        
        const originalSend = xhr.send;
        xhr.send = function(body) {
          xhr.requestBody = body;
          originalSend.call(xhr, body);
        };
        
        return originalOpen.apply(this, arguments);
      };
    })();
  `;
}
