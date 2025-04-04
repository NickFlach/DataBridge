import { pool } from '../server/db';

/**
 * Add missing require_location column to zk_engagement_rituals table
 * 
 * FUTURE DEVELOPER NOTE: 
 * This is part of our QA pipeline for fixing non-working modal buttons.
 * The database schema must align perfectly with our application models.
 * Whenever adding new features, always add the corresponding DB columns
 * before deploying the feature to production.
 */
async function addRequireLocationColumn() {
  console.log('Adding require_location column to zk_engagement_rituals table...');
  
  try {
    // Add require_location column to zk_engagement_rituals table if it doesn't exist
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_engagement_rituals' AND column_name = 'require_location'
        ) THEN
          ALTER TABLE zk_engagement_rituals ADD COLUMN require_location BOOLEAN NOT NULL DEFAULT false;
        END IF;
      END $$;
    `);
    
    console.log('require_location column added successfully.');
  } catch (error) {
    console.error('Error adding require_location column:', error);
  } finally {
    await pool.end();
  }
}

// Run the function
addRequireLocationColumn()
  .then(() => console.log('Migration completed'))
  .catch(err => console.error('Migration failed:', err));