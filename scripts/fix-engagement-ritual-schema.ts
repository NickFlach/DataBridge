/**
 * Fix zk_engagement_rituals table schema to match Drizzle definition
 * 
 * FUTURE DEVELOPER NOTE: 
 * This is part of our QA pipeline for fixing database schema issues.
 * The database schema for zk_engagement_rituals needs to be aligned with the Drizzle schema.
 * This script makes the start_date and verification_threshold fields nullable.
 */

import { pool } from "../server/db";

/**
 * Fix the zk_engagement_rituals table schema
 */
async function fixEngagementRitualSchema() {
  try {
    console.log("Fixing schema for zk_engagement_rituals table...");
    
    // Make start_date nullable
    await pool.query(`
      ALTER TABLE zk_engagement_rituals
      ALTER COLUMN start_date DROP NOT NULL
    `);
    console.log("✅ Made start_date column nullable");
    
    // Make verification_threshold nullable
    await pool.query(`
      ALTER TABLE zk_engagement_rituals
      ALTER COLUMN verification_threshold DROP NOT NULL
    `);
    console.log("✅ Made verification_threshold column nullable");
    
    // Check if a ritual_type column is required and non-nullable
    await pool.query(`
      ALTER TABLE zk_engagement_rituals
      ALTER COLUMN ritual_type DROP NOT NULL
    `);
    console.log("✅ Made ritual_type column nullable");
    
    console.log("✅ Successfully fixed schema for zk_engagement_rituals table.");
  } catch (error) {
    console.error("❌ Error fixing schema:", error);
    throw error;
  } finally {
    // End the pool
    await pool.end();
  }
}

// Run the function
(async () => {
  try {
    await fixEngagementRitualSchema();
    console.log("✅ Migration completed successfully.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
})();