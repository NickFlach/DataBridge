/**
 * Add missing privacy_level column to zk_engagement_rituals table
 * 
 * FUTURE DEVELOPER NOTE: 
 * This is part of our QA pipeline for fixing database schema issues.
 * The privacy_level column was defined in the Drizzle schema but was missing in the database.
 * This script adds the column with a default value to ensure database schema alignment with the application model.
 */
import { db } from '../server/db';
import { sql } from 'drizzle-orm';

async function addPrivacyLevelColumn() {
  try {
    // Check if column exists first
    const checkResult = await db.execute(sql`
      SELECT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name='zk_engagement_rituals' AND column_name='privacy_level'
      );
    `);
    
    const columnExists = checkResult[0]?.exists || false;
    
    if (!columnExists) {
      console.log('Adding privacy_level column to zk_engagement_rituals table...');
      await db.execute(sql`
        ALTER TABLE zk_engagement_rituals 
        ADD COLUMN privacy_level TEXT NOT NULL DEFAULT 'HIGH';
      `);
      console.log('privacy_level column added successfully.');
    } else {
      console.log('privacy_level column already exists in zk_engagement_rituals table.');
    }
  } catch (error) {
    console.error('Error adding privacy_level column:', error);
    throw error;
  }
}

// Execute the function
addPrivacyLevelColumn()
  .then(() => {
    console.log('Migration completed successfully.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });