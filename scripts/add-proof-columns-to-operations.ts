/**
 * Add proof verification columns to field_operations table
 * 
 * FUTURE DEVELOPER NOTE: 
 * This is part of our QA pipeline for fixing database schema issues.
 * The field_operations table needs columns for tracking proof verification.
 * This script adds the proof_id, verification_status, and engagement_hash columns.
 */

import { pool } from "../server/db";

/**
 * Add proof verification columns to field_operations table
 */
async function addProofColumnsToOperations() {
  try {
    console.log("Adding proof verification columns to field_operations table...");
    
    // Check if the proof_id column already exists
    const checkResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'field_operations' AND column_name = 'proof_id'
    `);
    
    if (checkResult.rowCount && checkResult.rowCount > 0) {
      console.log("✅ Columns already exist in field_operations table.");
      return;
    }
    
    // Add the proof_id column
    await pool.query(`
      ALTER TABLE field_operations
      ADD COLUMN proof_id INTEGER,
      ADD COLUMN verification_status TEXT,
      ADD COLUMN engagement_hash TEXT
    `);
    
    // Add foreign key constraint
    await pool.query(`
      ALTER TABLE field_operations
      ADD CONSTRAINT fk_field_operations_proof
      FOREIGN KEY (proof_id) REFERENCES zk_proof_submissions(id)
    `);
    
    console.log("✅ Successfully added proof verification columns to field_operations table.");
  } catch (error) {
    console.error("❌ Error adding proof columns:", error);
    throw error;
  } finally {
    // End the pool
    await pool.end();
  }
}

// Run the function
(async () => {
  try {
    await addProofColumnsToOperations();
    console.log("✅ Migration completed successfully.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
})();