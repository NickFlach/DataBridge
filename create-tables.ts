import { pool } from './server/db';

console.log('Creating tables in the database...');

async function createTables() {
  try {
    console.log('Running SQL migrations...');
    
    // Execute SQL to create tables
    await pool.query(`
      -- Users table
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        access_code TEXT NOT NULL UNIQUE,
        role TEXT
      );
      
      -- Team members table
      CREATE TABLE IF NOT EXISTS team_members (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        role TEXT NOT NULL,
        status TEXT NOT NULL,
        initials TEXT NOT NULL,
        color TEXT NOT NULL,
        code_name TEXT,
        clearance_level TEXT NOT NULL,
        specialization TEXT,
        field_experience INTEGER NOT NULL,
        active_deployment BOOLEAN NOT NULL
      );
      
      -- Development plans
      CREATE TABLE IF NOT EXISTS development_plans (
        id SERIAL PRIMARY KEY,
        team_member_id INTEGER NOT NULL REFERENCES team_members(id),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        skill_category TEXT NOT NULL,
        priority TEXT NOT NULL,
        status TEXT NOT NULL,
        completion_percentage INTEGER NOT NULL,
        start_date TIMESTAMP NOT NULL,
        target_date TIMESTAMP NOT NULL,
        proof_id INTEGER REFERENCES zk_proof_submissions(id),
        engagement_hash TEXT, -- Stores hash of engagement proof
        verification_status TEXT -- Status of verification (PENDING, VERIFIED, REJECTED)
      );
      
      -- Field operations
      CREATE TABLE IF NOT EXISTS field_operations (
        id SERIAL PRIMARY KEY,
        team_member_id INTEGER NOT NULL REFERENCES team_members(id),
        code_name TEXT NOT NULL,
        description TEXT NOT NULL,
        location TEXT NOT NULL,
        status TEXT NOT NULL,
        security_level TEXT NOT NULL,
        start_date TIMESTAMP NOT NULL,
        end_date TIMESTAMP,
        notes TEXT,
        proof_id INTEGER REFERENCES zk_proof_submissions(id),
        engagement_hash TEXT, -- Stores hash of engagement proof
        verification_status TEXT -- Status of verification (PENDING, VERIFIED, REJECTED)
      );
      
      -- Objectives
      CREATE TABLE IF NOT EXISTS objectives (
        id SERIAL PRIMARY KEY,
        description TEXT NOT NULL,
        progress INTEGER NOT NULL,
        priority TEXT NOT NULL,
        assigned_to_id INTEGER REFERENCES users(id)
      );
      
      -- Operation logs
      CREATE TABLE IF NOT EXISTS operation_logs (
        id SERIAL PRIMARY KEY,
        operator_id INTEGER NOT NULL REFERENCES users(id),
        message TEXT NOT NULL,
        is_alert BOOLEAN NOT NULL,
        timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      
      -- Messages
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        sender_id INTEGER NOT NULL REFERENCES users(id),
        content TEXT NOT NULL,
        is_classified BOOLEAN NOT NULL,
        timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      
      -- ZK Identities
      CREATE TABLE IF NOT EXISTS zk_identities (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        identity_commitment TEXT NOT NULL UNIQUE,
        identity_secret TEXT,
        creation_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_used TIMESTAMP,
        status TEXT NOT NULL,
        metadata JSONB
      );
      
      -- ZK Agent Groups
      CREATE TABLE IF NOT EXISTS zk_agent_groups (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        required_level TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        group_admin_id INTEGER REFERENCES users(id),
        metadata JSONB
      );
      
      -- ZK Group Memberships
      CREATE TABLE IF NOT EXISTS zk_group_memberships (
        id SERIAL PRIMARY KEY,
        identity_id INTEGER NOT NULL REFERENCES zk_identities(id),
        group_id INTEGER NOT NULL REFERENCES zk_agent_groups(id),
        active BOOLEAN NOT NULL DEFAULT TRUE,
        join_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        metadata JSONB
      );
      
      -- ZK Engagement Rituals
      CREATE TABLE IF NOT EXISTS zk_engagement_rituals (
        id SERIAL PRIMARY KEY,
        group_id INTEGER NOT NULL REFERENCES zk_agent_groups(id),
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        verification_circuit TEXT NOT NULL, -- Type of ZK circuit to use
        start_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        end_date TIMESTAMP,
        verification_threshold INTEGER NOT NULL DEFAULT 1,
        challenge TEXT, -- Optional additional challenge data
        require_location BOOLEAN NOT NULL DEFAULT FALSE,
        require_time BOOLEAN NOT NULL DEFAULT TRUE,
        privacy_level TEXT NOT NULL DEFAULT 'HIGH',
        frequency TEXT NOT NULL DEFAULT 'DAILY',
        active BOOLEAN NOT NULL DEFAULT TRUE,
        metadata JSONB,
        ritual_type TEXT NOT NULL DEFAULT 'ENGAGEMENT',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      
      -- ZK Proof Submissions
      CREATE TABLE IF NOT EXISTS zk_proof_submissions (
        id SERIAL PRIMARY KEY,
        ritual_id INTEGER NOT NULL REFERENCES zk_engagement_rituals(id),
        group_id INTEGER NOT NULL REFERENCES zk_agent_groups(id),
        proof TEXT NOT NULL,
        public_signals TEXT NOT NULL,
        nullifier_hash TEXT NOT NULL UNIQUE,
        timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        verified BOOLEAN NOT NULL DEFAULT FALSE,
        verified_at TIMESTAMP,
        verifier_challenge_hash TEXT,
        metadata JSONB
      );
      
      -- ZK Badges
      CREATE TABLE IF NOT EXISTS zk_badges (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        ritual_id INTEGER REFERENCES zk_engagement_rituals(id),
        image_url TEXT,
        required_proofs INTEGER NOT NULL,
        creation_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        category TEXT,
        badge_level INTEGER,
        metadata JSONB
      );
      
      -- ZK Badge Awards
      CREATE TABLE IF NOT EXISTS zk_badge_awards (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        badge_id INTEGER NOT NULL REFERENCES zk_badges(id),
        awarded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        proof_count INTEGER NOT NULL,
        publicly_visible BOOLEAN NOT NULL DEFAULT TRUE
      );
      
      -- Encrypted Messages
      CREATE TABLE IF NOT EXISTS encrypted_messages (
        id SERIAL PRIMARY KEY,
        priority TEXT,
        sender_id INTEGER NOT NULL REFERENCES users(id),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        group_id INTEGER NOT NULL REFERENCES zk_agent_groups(id),
        encrypted_content TEXT NOT NULL,
        iv TEXT NOT NULL,
        ephem_public_key TEXT NOT NULL,
        mac TEXT NOT NULL,
        message_type TEXT NOT NULL DEFAULT 'MESSAGE',
        thread_id TEXT
      );
    `);
    
    console.log('Tables created successfully!');
  } catch (error) {
    console.error('Error creating tables:', error);
  } finally {
    // Close the connection pool
    await pool.end();
    process.exit(0);
  }
}

createTables();