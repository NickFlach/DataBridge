/**
 * Add missing index column to zk_group_memberships table
 * 
 * FUTURE DEVELOPER NOTE: 
 * This is part of our QA pipeline for fixing database schema issues.
 * The index column was defined in the Drizzle schema but was missing in the database.
 * This script adds the column with a default value to ensure database schema alignment with the application model.
 */

import { pool } from "../server/db";
import { fileURLToPath } from 'url';
import path from 'path';

// Get the current module's URL
const __filename = fileURLToPath(import.meta.url);

/**
 * Add missing index column to zk_group_memberships table
 */
async function addMembershipIndexColumn() {
  try {
    console.log("Checking if index column exists in zk_group_memberships table...");
    
    // Check if the column already exists
    const checkResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'zk_group_memberships' AND column_name = 'index'
    `);
    
    if (checkResult.rowCount && checkResult.rowCount > 0) {
      console.log("✅ Column 'index' already exists in zk_group_memberships table.");
      return;
    }
    
    console.log("Adding 'index' column to zk_group_memberships table...");
    
    // Add the column
    await pool.query(`
      ALTER TABLE zk_group_memberships
      ADD COLUMN "index" INTEGER NOT NULL DEFAULT 0
    `);
    
    console.log("✅ Successfully added 'index' column to zk_group_memberships table.");
  } catch (error) {
    console.error("❌ Error adding 'index' column:", error);
    throw error;
  } finally {
    // End the pool
    await pool.end();
  }
}

// Run the function if this script is executed directly
if (import.meta.url === `file://${__filename}`) {
  addMembershipIndexColumn()
    .then(() => {
      console.log("✅ Migration completed successfully.");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Migration failed:", error);
      process.exit(1);
    });
}

export { addMembershipIndexColumn };