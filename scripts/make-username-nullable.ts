/**
 * Make username field nullable in users table
 * 
 * This script makes the username field nullable in the users table, allowing
 * our system to work with just codename and PIN for authentication.
 */

import { db, pool } from '../server/db';
import { sql } from 'drizzle-orm';

/**
 * Make the username field nullable in the users table
 */
async function makeUsernameNullable() {
  try {
    console.log('Making username field nullable in users table...');
    
    // Use raw SQL to alter the column constraint
    await db.execute(sql`
      ALTER TABLE users 
      ALTER COLUMN username DROP NOT NULL;
    `);
    
    console.log('Successfully made username field nullable!');
  } catch (error) {
    console.error('Error making username field nullable:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run the function if this file is executed directly
makeUsernameNullable().then(() => {
  console.log('Operation completed successfully!');
  process.exit(0);
}).catch(error => {
  console.error('Operation failed:', error);
  process.exit(1);
});
