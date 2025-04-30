import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import session from 'express-session';
import MemoryStore from 'memorystore';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { isProduction, isDevelopment, logEnvironmentInfo } from './utils/environment';
import { wsTestPageMiddleware } from './middleware/wsTestPageMiddleware';

// Set up __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Log environment information on startup
logEnvironmentInfo();

// Properly declare session to fix type issues
declare module 'express-session' {
  interface SessionData {
    userId?: number;
  }
}

const MemoryStoreSession = MemoryStore(session);
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Register WebSocket test page middleware
app.use(wsTestPageMiddleware);

// Validate required environment variables for production
if (isProduction) {
  const requiredEnvVars = [
    'SESSION_SECRET',
    'DATABASE_URL',
    'OPENAI_API_KEY'
  ];
  
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    console.error('FATAL: Missing required environment variables for production:');
    console.error(missingVars.join(', '));
    console.error('Application startup aborted for security reasons.');
    process.exit(1);
  }
}

// Import environment settings for authentication
import { FEATURES } from './utils/environment';

// Set up session middleware with environment-specific settings
app.use(session({
  secret: isProduction 
    ? process.env.SESSION_SECRET! 
    : 'esco-automation-dev-secret-key',
  resave: false,
  saveUninitialized: false,
  store: new MemoryStoreSession({
    checkPeriod: 86400000 // Prune expired entries every 24h
  }),
  cookie: {
    secure: isProduction && !FEATURES.ALLOW_INSECURE_COOKIES, // HTTPS only in production unless explicitly disabled
    httpOnly: true,       // No JS access to cookies
    sameSite: 'lax',      // More permissive CSRF protection to work in iframe/redirects
    maxAge: FEATURES.AUTH_SESSION_TIMEOUT   // Use timeout from environment settings
  }
}));

// Log session configuration for debugging
if (FEATURES.AUTH_DEBUG || FEATURES.VERBOSE_LOGGING) {
  console.log('Session configuration:', {
    secure: isProduction && !FEATURES.ALLOW_INSECURE_COOKIES,
    sameSite: 'lax',
    maxAge: FEATURES.AUTH_SESSION_TIMEOUT,
    allowInsecureCookies: FEATURES.ALLOW_INSECURE_COOKIES,
    skipAuthValidation: FEATURES.SKIP_AUTH_VALIDATION,
    authDebug: FEATURES.AUTH_DEBUG
  });
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Import user initialization function
import { initializeUsers } from './initUsers';

// Import deployment data seeding function
import { seedDeploymentData } from './seedDeployment';

// Import advanced security features
import { initializeAdvancedSecurityTables, registerAdvancedSecurityRoutes } from './advancedSecurityIntegration';

(async () => {
  // Initialize the Flaukowski user before starting the server
  try {
    await initializeUsers();
    console.log('User initialization complete - Authentication credentials configured');
    
    // Always seed deployment data in any environment
    // But use environment-specific checks within the seed function
    await seedDeploymentData();
    console.log('Database seeding completed');

  } catch (error) {
    console.error('Error initializing users:', error);
  }
  
  // Initialize advanced security features
  try {
    await initializeAdvancedSecurityTables();
    console.log('Advanced security tables initialized');
  } catch (error) {
    console.error('Error initializing advanced security tables:', error);
  }
  
  // Serve the public directory for static files
  app.use(express.static(path.join(__dirname, '../public')));
  console.log('Static files from public directory are now being served');
  
  // Register advanced security routes
  registerAdvancedSecurityRoutes(app);
  
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`Server running in ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'} mode on port ${port}`);
    
    // Additional startup diagnostics in development mode
    if (isDevelopment) {
      log(`API URL: http://localhost:${port}/api`);
      log(`Development server: http://localhost:${port}`);
    }
  });
})();
