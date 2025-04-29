/**
 * Fix missing columns in ZK identities table
 * 
 * This script adds missing columns to the zkIdentities table that are
 * defined in the schema but missing in the database.
 */

import { db, pool } from '../server/db';
import { sql } from 'drizzle-orm';

async function fixZkIdentityColumns() {
  try {
    console.log('Checking and fixing ZK identity columns...');
    
    // First, let's see the actual structure of the table
    console.log('Current zk_identities table structure:');
    const tableStructure = await db.execute(sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'zk_identities'
      ORDER BY ordinal_position;
    `);
    
    console.log(tableStructure);
    
    // Check if the columns exist first to avoid errors
    const checkResult = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'zk_identities' 
      AND column_name = 'identity_trapdoor';
    `);
    
    console.log('Check result:', checkResult);
    
    // Only add columns if they don't exist
    if (checkResult.rows?.length === 0) {
      console.log('Adding missing identity_trapdoor and identity_nullifier columns...');
      
      await db.execute(sql`
        ALTER TABLE zk_identities 
        ADD COLUMN IF NOT EXISTS identity_trapdoor TEXT,
        ADD COLUMN IF NOT EXISTS identity_nullifier TEXT;
      `);
      
      console.log('Successfully added missing columns to zk_identities table!');
    } else {
      console.log('Columns already exist, no changes needed.');
    }
  } catch (error) {
    console.error('Error fixing ZK identity columns:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run the function
fixZkIdentityColumns().then(() => {
  console.log('Operation completed successfully!');
  process.exit(0);
}).catch(error => {
  console.error('Operation failed:', error);
  process.exit(1);
});
