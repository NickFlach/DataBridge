/**
 * =========================================================================
 * DATABASE CONNECTION MANAGEMENT - CRITICAL INFRASTRUCTURE
 * =========================================================================
 * 
 * FUTURE SELF: This is our database connection layer. DO NOT MODIFY without
 * thorough testing and understanding all dependencies.
 *
 * DATABASE CONFIGURATION:
 * - We use Neon PostgreSQL for serverless, scalable SQL
 * - Connection pooling is critical for performance under load
 * - WebSocket constructor is required for Neon's serverless driver
 * 
 * ENVIRONMENT REQUIREMENTS:
 * - DATABASE_URL environment variable MUST be set
 * - Format: postgresql://username:password@hostname:port/database
 * 
 * CRITICAL OPERATIONS NOTES:
 * - Database migrations should be run using `npm run db:push` 
 * - NEVER manually modify the database schema directly
 * - Schema changes MUST be made in shared/schema.ts first
 * - Connection is shared across all instances - pool size matters!
 * 
 * WARNING FOR PRODUCTION:
 * - Always use connection pooling in production
 * - Consider read replicas for high-load scenarios
 * - Backup the database regularly - our data is mission-critical
 * =========================================================================
 */

import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

// Required for Neon Serverless to function properly
neonConfig.webSocketConstructor = ws;

// Critical error checking - database connection is mandatory
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });
export { neonConfig };
