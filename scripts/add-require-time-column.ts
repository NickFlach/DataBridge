/**
 * Add missing require_time column to zk_engagement_rituals table
 * 
 * FUTURE DEVELOPER NOTE: 
 * This is part of our QA pipeline for fixing database schema issues.
 * The require_time column was defined in the Drizzle schema but was missing in the database.
 * This script adds the column with a default value to ensure database schema alignment with the application model.
 */
import { db } from '../server/db';
import { sql } from 'drizzle-orm';

async function addRequireTimeColumn() {
  try {
    // Check if column exists first
    const checkResult = await db.execute(sql`
      SELECT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name='zk_engagement_rituals' AND column_name='require_time'
      );
    `);
    
    const columnExists = checkResult[0]?.exists || false;
    
    if (!columnExists) {
      console.log('Adding require_time column to zk_engagement_rituals table...');
      await db.execute(sql`
        ALTER TABLE zk_engagement_rituals 
        ADD COLUMN require_time BOOLEAN NOT NULL DEFAULT TRUE;
      `);
      console.log('require_time column added successfully.');
    } else {
      console.log('require_time column already exists in zk_engagement_rituals table.');
    }
  } catch (error) {
    console.error('Error adding require_time column:', error);
    throw error;
  }
}

// Execute the function
addRequireTimeColumn()
  .then(() => {
    console.log('Migration completed successfully.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });