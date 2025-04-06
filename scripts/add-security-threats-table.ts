/**
 * Add security_threats table to database
 * 
 * FUTURE DEVELOPER NOTE: 
 * This is part of our QA pipeline for adding persistence to security monitoring.
 * This script creates the security_threats table to store login attempts and threat data.
 */

import { db } from "../server/db";
import { securityThreats } from "../shared/schema";
import { sql } from "drizzle-orm";

/**
 * Create the security_threats table if it doesn't exist
 */
async function createSecurityThreatsTable() {
  try {
    console.log("Creating security_threats table...");
    
    // Check if table exists
    const tableExists = await db.execute(sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'security_threats'
      ) AS exists;
    `);
    
    if (tableExists[0] && tableExists[0].exists) {
      console.log("Table security_threats already exists");
      return;
    }
    
    // Create the table using the schema definition
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS security_threats (
        id SERIAL PRIMARY KEY,
        access_code TEXT NOT NULL,
        access_code_masked TEXT,
        timestamp TIMESTAMP DEFAULT NOW() NOT NULL,
        ip_address TEXT NOT NULL,
        user_agent TEXT,
        headers JSONB,
        geo_location JSONB,
        fingerprint TEXT,
        threat_score INTEGER,
        pattern_analysis TEXT,
        blocked_status TEXT DEFAULT 'none',
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);
    
    console.log("Successfully created security_threats table");
  } catch (error) {
    console.error("Error creating security_threats table:", error);
    throw error;
  }
}

// Run the function
createSecurityThreatsTable()
  .then(() => {
    console.log("Script completed successfully");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Script failed:", err);
    process.exit(1);
  });