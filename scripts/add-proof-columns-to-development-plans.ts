/**
 * Add proof verification columns to development_plans table
 */

import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

// Configure Neon to use WebSockets
neonConfig.webSocketConstructor = ws;

// Create a connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function addProofColumnsToDevelopmentPlans() {
  try {
    console.log("Adding proof verification columns to development_plans table...");
    
    // Check if the proof_id column already exists
    const checkResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'development_plans' AND column_name = 'proof_id'
    `);
    
    if (checkResult.rowCount && checkResult.rowCount > 0) {
      console.log("✅ Columns already exist in development_plans table.");
      return;
    }
    
    // Add the proof_id column
    await pool.query(`
      ALTER TABLE development_plans
      ADD COLUMN proof_id INTEGER,
      ADD COLUMN verification_status TEXT,
      ADD COLUMN engagement_hash TEXT
    `);
    
    // Add foreign key constraint
    await pool.query(`
      ALTER TABLE development_plans
      ADD CONSTRAINT fk_development_plans_proof
      FOREIGN KEY (proof_id) REFERENCES zk_proof_submissions(id)
    `);
    
    console.log("✅ Successfully added proof verification columns to development_plans table.");
  } catch (error) {
    console.error("❌ Error adding proof columns:", error);
    throw error;
  } finally {
    // End the pool
    await pool.end();
  }
}

// Run the migration
addProofColumnsToDevelopmentPlans()
  .then(() => {
    console.log("Migration completed successfully");
    process.exit(0);
  })
  .catch(error => {
    console.error("Migration failed:", error);
    process.exit(1);
  });