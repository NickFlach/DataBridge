import { pool } from '../server/db';

/**
 * Add the missing columns to the ZK related tables
 */
async function addMissingColumns() {
  console.log('Adding missing columns to ZK tables...');
  
  try {
    // Add verification_circuit column to zk_engagement_rituals table if it doesn't exist
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_engagement_rituals' AND column_name = 'verification_circuit'
        ) THEN
          ALTER TABLE zk_engagement_rituals ADD COLUMN verification_circuit TEXT NOT NULL DEFAULT 'semaphore';
        END IF;
      END $$;
    `);
    
    // Add rarity column to zk_badges table if it doesn't exist
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_badges' AND column_name = 'rarity'
        ) THEN
          ALTER TABLE zk_badges ADD COLUMN rarity TEXT NOT NULL DEFAULT 'COMMON';
        END IF;
      END $$;
    `);
    
    // Add frequency column to zk_engagement_rituals table if it doesn't exist
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_engagement_rituals' AND column_name = 'frequency'
        ) THEN
          ALTER TABLE zk_engagement_rituals ADD COLUMN frequency TEXT NOT NULL DEFAULT 'DAILY';
        END IF;
      END $$;
    `);
    
    // Add created_at column to zk_badges table if it doesn't exist
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_badges' AND column_name = 'created_at'
        ) THEN
          ALTER TABLE zk_badges ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
        END IF;
      END $$;
    `);
    
    // Add created_at column to zk_engagement_rituals table if it doesn't exist
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_engagement_rituals' AND column_name = 'created_at'
        ) THEN
          ALTER TABLE zk_engagement_rituals ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
        END IF;
      END $$;
    `);
    
    // Add updated_at column to zk_engagement_rituals table if it doesn't exist
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_engagement_rituals' AND column_name = 'updated_at'
        ) THEN
          ALTER TABLE zk_engagement_rituals ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
        END IF;
      END $$;
    `);
    
    // Remove trapdoor and nullifier columns from zk_identities if they exist
    await pool.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_identities' AND column_name = 'trapdoor'
        ) THEN
          ALTER TABLE zk_identities DROP COLUMN trapdoor;
        END IF;
      END $$;
    `);
    
    await pool.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = 'zk_identities' AND column_name = 'nullifier'
        ) THEN
          ALTER TABLE zk_identities DROP COLUMN nullifier;
        END IF;
      END $$;
    `);
    
    console.log('All missing columns added successfully.');
  } catch (error) {
    console.error('Error adding missing columns:', error);
  } finally {
    await pool.end();
  }
}

// Run the function
addMissingColumns()
  .then(() => console.log('Migration completed'))
  .catch(err => console.error('Migration failed:', err));