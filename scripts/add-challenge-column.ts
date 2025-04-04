import { db } from '../server/db';
import { sql } from 'drizzle-orm';

/**
 * Add missing challenge column to zk_engagement_rituals table
 */
async function addChallengeColumn() {
  console.log('Adding missing challenge column to zk_engagement_rituals table...');
  
  try {
    // Check if the column already exists
    const checkColumn = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'zk_engagement_rituals' 
      AND column_name = 'challenge';
    `);
    
    if (checkColumn.rows.length === 0) {
      // Column doesn't exist, add it
      await db.execute(sql`
        ALTER TABLE zk_engagement_rituals 
        ADD COLUMN challenge TEXT DEFAULT NULL;
      `);
      console.log('Added challenge column to zk_engagement_rituals table');
    } else {
      console.log('Challenge column already exists in zk_engagement_rituals table');
    }
    
    console.log('Column migration completed successfully.');
  } catch (error) {
    console.error('Failed to add challenge column:', error);
    throw error;
  }
}

// Run the migration
addChallengeColumn()
  .then(() => {
    console.log('Migration completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });