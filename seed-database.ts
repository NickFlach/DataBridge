import { pool, neonConfig } from './server/db';
import ws from 'ws';

// Configure Neon to use WebSockets
neonConfig.webSocketConstructor = ws;

console.log('Seeding database with initial data...');

async function seedDatabase() {
  try {
    console.log('Checking database tables...');
    
    // Check if tables exist, create them if not
    await ensureTables();
    
    console.log('Inserting initial users...');
    
    // Insert users
    const usersResult = await pool.query(`
      INSERT INTO users (username, password, access_code, role)
      VALUES 
        ('admin', 'admin123', '1234', 'Administrator'),
        ('analyst', 'analyst123', '5678', 'Analyst'),
        ('operator', 'operator123', '9012', 'Operator')
      ON CONFLICT (username) DO NOTHING
      RETURNING *;
    `);
    
    if (usersResult.rows.length === 0) {
      console.log('Users already exist, skipping...');
      // Get existing user IDs
      const existingUsers = await pool.query(`
        SELECT id, username, role FROM users
        WHERE username IN ('admin', 'analyst', 'operator');
      `);
      
      console.log('Existing users:', existingUsers.rows);
      await createData(existingUsers.rows);
    } else {
      console.log('Users created:', usersResult.rows);
      await createData(usersResult.rows);
    }
    
    // Create some field operations if needed
    await createFieldOperations();
    
    // Create ZK identities and groups
    await createZkEntities();
    
    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    // Close the connection pool
    await pool.end();
    process.exit(0);
  }
}

async function ensureTables() {
  try {
    // Check and create required tables
    // Note: In production, we would use migrations instead of direct table creation

    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        access_code VARCHAR(50) UNIQUE NOT NULL,
        role VARCHAR(50) NOT NULL
      );
    `);

    // Team members table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS team_members (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        role VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL,
        initials VARCHAR(10),
        color VARCHAR(50),
        code_name VARCHAR(50),
        clearance_level VARCHAR(50),
        specialization VARCHAR(100),
        field_experience INTEGER,
        active_deployment BOOLEAN DEFAULT false
      );
    `);

    // Objectives table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS objectives (
        id SERIAL PRIMARY KEY,
        description TEXT NOT NULL,
        progress INTEGER DEFAULT 0,
        priority VARCHAR(50),
        assigned_to_id INTEGER REFERENCES users(id)
      );
    `);

    // Development plans table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS development_plans (
        id SERIAL PRIMARY KEY,
        team_member_id INTEGER REFERENCES team_members(id),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        skill_category VARCHAR(50),
        priority VARCHAR(50),
        status VARCHAR(50),
        completion_percentage INTEGER DEFAULT 0,
        start_date TIMESTAMP,
        target_date TIMESTAMP,
        proof_id INTEGER,
        verification_status TEXT,
        engagement_hash TEXT
      );
    `);

    // Field operations table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS field_operations (
        id SERIAL PRIMARY KEY,
        operator_id INTEGER REFERENCES users(id),
        timestamp TIMESTAMP DEFAULT NOW(),
        location_lat FLOAT,
        location_lng FLOAT,
        status VARCHAR(50),
        description TEXT,
        risk_level VARCHAR(50),
        proof_id INTEGER,
        verification_status TEXT,
        engagement_hash TEXT
      );
    `);

    // ZK identities table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS zk_identities (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        identity_commitment TEXT UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // ZK agent groups table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS zk_agent_groups (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        depth INTEGER NOT NULL DEFAULT 20
      );
    `);

    // ZK group memberships table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS zk_group_memberships (
        id SERIAL PRIMARY KEY,
        group_id INTEGER REFERENCES zk_agent_groups(id),
        identity_id INTEGER REFERENCES zk_identities(id),
        index INTEGER,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(group_id, identity_id)
      );
    `);

    // ZK engagement rituals table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS zk_engagement_rituals (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        group_id INTEGER REFERENCES zk_agent_groups(id),
        start_date TIMESTAMP,
        interval_hours INTEGER,
        verification_threshold INTEGER,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        privacy_level VARCHAR(50) DEFAULT 'medium',
        require_location BOOLEAN DEFAULT false,
        require_time BOOLEAN DEFAULT false,
        challenge TEXT
      );
    `);

    // ZK badges table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS zk_badges (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        image_url TEXT,
        criteria TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // ZK awards table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS zk_awards (
        id SERIAL PRIMARY KEY,
        badge_id INTEGER REFERENCES zk_badges(id),
        identity_id INTEGER REFERENCES zk_identities(id),
        awarded_at TIMESTAMP DEFAULT NOW(),
        proof_id INTEGER
      );
    `);

    // ZK proof submissions table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS zk_proof_submissions (
        id SERIAL PRIMARY KEY,
        ritual_id INTEGER REFERENCES zk_engagement_rituals(id),
        identity_commitment TEXT NOT NULL,
        external_nullifier TEXT NOT NULL,
        nullifier_hash TEXT UNIQUE NOT NULL,
        signal TEXT,
        proof TEXT NOT NULL,
        timestamp TIMESTAMP DEFAULT NOW(),
        verified BOOLEAN DEFAULT false,
        location_lat FLOAT,
        location_lng FLOAT
      );
    `);

    console.log('Tables created or verified successfully');
  } catch (error) {
    console.error('Error ensuring tables exist:', error);
    throw error;
  }
}

async function createData(users: any[]) {
  try {
    // Map users to their IDs
    const userMap = new Map();
    for (const user of users) {
      userMap.set(user.username || user.role.toLowerCase(), user.id);
    }
    
    const adminId = userMap.get('admin') || userMap.get('Administrator');
    const analystId = userMap.get('analyst') || userMap.get('Analyst');
    const operatorId = userMap.get('operator') || userMap.get('Operator');
    
    // Add team members
    console.log('Creating team members...');
    const teamMembersResult = await pool.query(`
      INSERT INTO team_members 
        (user_id, role, status, initials, color, code_name, clearance_level, specialization, field_experience, active_deployment)
      VALUES 
        ($1, 'Administrator', 'active', 'AD', 'phosphor', 'ORACLE', 'LEVEL_5', 'Cryptography', 12, false),
        ($2, 'Analyst', 'focused', 'AN', 'amber', 'FALCON', 'LEVEL_4', 'Data Analytics', 8, false),
        ($3, 'Operator', 'active', 'OP', 'static-dark', 'SHADOW', 'LEVEL_3', 'Field Ops', 15, true)
      ON CONFLICT DO NOTHING
      RETURNING id;
    `, [adminId, analystId, operatorId]);
    
    if (teamMembersResult.rows.length === 0) {
      console.log('Team members already exist, retrieving existing IDs...');
      const existingMembers = await pool.query(`
        SELECT id, user_id FROM team_members
        WHERE user_id IN ($1, $2, $3);
      `, [adminId, analystId, operatorId]);
      
      console.log('Existing team members:', existingMembers.rows);
      
      // Map team members to their IDs
      const teamMemberMap = new Map();
      for (const member of existingMembers.rows) {
        if (member.user_id === adminId) teamMemberMap.set('admin', member.id);
        if (member.user_id === analystId) teamMemberMap.set('analyst', member.id);
        if (member.user_id === operatorId) teamMemberMap.set('operator', member.id);
      }
      
      await createObjectives([adminId, analystId, operatorId]);
      await createDevelopmentPlans([
        teamMemberMap.get('admin'), 
        teamMemberMap.get('analyst'), 
        teamMemberMap.get('operator')
      ]);
    } else {
      console.log('Team members created:', teamMembersResult.rows);
      const adminMemberId = teamMembersResult.rows[0].id;
      const analystMemberId = teamMembersResult.rows[1].id;
      const operatorMemberId = teamMembersResult.rows[2].id;
      
      await createObjectives([adminId, analystId, operatorId]);
      await createDevelopmentPlans([adminMemberId, analystMemberId, operatorMemberId]);
    }
  } catch (error) {
    console.error('Error creating additional data:', error);
  }
}

async function createObjectives(userIds: number[]) {
  try {
    console.log('Creating objectives...');
    const objectivesResult = await pool.query(`
      INSERT INTO objectives 
        (description, progress, priority, assigned_to_id)
      VALUES 
        ('Monitor pipeline system performance', 75, 'HIGH', $1),
        ('Analyze production data anomalies', 30, 'MEDIUM', $2),
        ('Review security protocols', 10, 'HIGH', $3)
      ON CONFLICT DO NOTHING
      RETURNING id;
    `, userIds);
    
    console.log('Objectives created:', objectivesResult.rows.length);
  } catch (error) {
    console.error('Error creating objectives:', error);
  }
}

async function createDevelopmentPlans(memberIds: number[]) {
  try {
    if (!memberIds.every(id => id)) {
      console.log('Missing team member IDs, skipping development plans');
      return;
    }
    
    console.log('Creating development plans...');
    const now = new Date();
    const threeMonthsLater = new Date();
    threeMonthsLater.setMonth(now.getMonth() + 3);
    
    const sixMonthsLater = new Date();
    sixMonthsLater.setMonth(now.getMonth() + 6);
    
    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(now.getMonth() - 2);
    
    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(now.getDate() - 5);
    
    const plansResult = await pool.query(`
      INSERT INTO development_plans 
        (team_member_id, title, description, skill_category, priority, status, completion_percentage, start_date, target_date)
      VALUES 
        ($1, 'Advanced Cryptographic Methods', 'Training in quantum-resistant cryptographic algorithms', 'SECURITY', 'HIGH', 'IN_PROGRESS', 45, $4, $5),
        ($2, 'Neural Network Pattern Recognition', 'Advanced training in detecting anomalies using AI methods', 'TECHNICAL', 'MEDIUM', 'PENDING', 15, $4, $6),
        ($3, 'Field Communication Protocols', 'Training on new secure field communication methods', 'FIELD_OPS', 'HIGH', 'COMPLETED', 100, $7, $8)
      ON CONFLICT DO NOTHING
      RETURNING id;
    `, [memberIds[0], memberIds[1], memberIds[2], now, threeMonthsLater, sixMonthsLater, twoMonthsAgo, fiveDaysAgo]);
    
    console.log('Development plans created:', plansResult.rows.length);
  } catch (error) {
    console.error('Error creating development plans:', error);
  }
}

async function createFieldOperations() {
  try {
    console.log('Creating field operations...');
    
    // Get operator user IDs
    const operatorsResult = await pool.query(`
      SELECT id FROM users WHERE role = 'Operator' OR username = 'operator'
    `);
    
    if (operatorsResult.rows.length === 0) {
      console.log('No operators found, skipping field operations');
      return;
    }
    
    const operatorId = operatorsResult.rows[0].id;
    
    // Create a few sample field operations
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    
    const twoDaysAgo = new Date(now);
    twoDaysAgo.setDate(now.getDate() - 2);
    
    const locations = [
      { lat: 37.7749, lng: -122.4194 },  // San Francisco
      { lat: 40.7128, lng: -74.0060 },   // New York
      { lat: 34.0522, lng: -118.2437 },  // Los Angeles
      { lat: 51.5074, lng: -0.1278 }     // London
    ];
    
    const statuses = ['ACTIVE', 'COMPLETED', 'PENDING'];
    const riskLevels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    
    // Insert sample operations
    for (let i = 0; i < 3; i++) {
      const location = locations[i % locations.length];
      const status = statuses[i % statuses.length];
      const riskLevel = riskLevels[i % riskLevels.length];
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      
      await pool.query(`
        INSERT INTO field_operations
          (operator_id, timestamp, location_lat, location_lng, status, description, risk_level)
        VALUES
          ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT DO NOTHING
      `, [
        operatorId,
        date.toISOString(),
        location.lat,
        location.lng,
        status,
        `Operation ${i + 1} - Secure facility inspection`,
        riskLevel
      ]);
    }
    
    console.log('Field operations created successfully');
  } catch (error) {
    console.error('Error creating field operations:', error);
  }
}

async function createZkEntities() {
  try {
    console.log('Creating ZK identities and groups...');
    
    // Get user IDs
    const usersResult = await pool.query(`
      SELECT id FROM users WHERE role IN ('Administrator', 'Operator', 'Analyst')
    `);
    
    if (usersResult.rows.length === 0) {
      console.log('No users found, skipping ZK entities');
      return;
    }
    
    // Create identities with fake commitments (would be proper commitments in real system)
    for (const user of usersResult.rows) {
      // Create a fake commitment (in reality this would be a proper Semaphore identity commitment)
      const fakeCommitment = `commitment_${user.id}_${Date.now()}`;
      
      await pool.query(`
        INSERT INTO zk_identities
          (user_id, identity_commitment)
        VALUES
          ($1, $2)
        ON CONFLICT DO NOTHING
      `, [user.id, fakeCommitment]);
    }
    
    // Create a test agent group
    const groupResult = await pool.query(`
      INSERT INTO zk_agent_groups
        (name, description, depth)
      VALUES
        ('Test Group Alpha', 'A test group for development', 20)
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    
    if (groupResult.rows.length > 0) {
      const groupId = groupResult.rows[0].id;
      
      // Get the identity IDs
      const identitiesResult = await pool.query(`SELECT id FROM zk_identities`);
      
      // Add identities to the group
      for (let i = 0; i < identitiesResult.rows.length; i++) {
        const identityId = identitiesResult.rows[i].id;
        
        await pool.query(`
          INSERT INTO zk_group_memberships
            (group_id, identity_id, index)
          VALUES
            ($1, $2, $3)
          ON CONFLICT DO NOTHING
        `, [groupId, identityId, i]);
      }
      
      // Create an engagement ritual
      const now = new Date();
      const startDate = new Date(now);
      startDate.setDate(now.getDate() - 7); // Start a week ago
      
      await pool.query(`
        INSERT INTO zk_engagement_rituals
          (name, description, group_id, start_date, interval_hours, verification_threshold, 
           privacy_level, require_location, require_time, challenge)
        VALUES
          ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT DO NOTHING
      `, [
        'Daily Check-in ' + Date.now(),
        'Daily verification of agent presence',
        groupId,
        startDate.toISOString(),
        24, // Every 24 hours
        3,  // Threshold of 3 verifications
        'medium',
        true,
        true,
        'standard-verification-v1'
      ]);
    }
    
    console.log('ZK entities created successfully');
  } catch (error) {
    console.error('Error creating ZK entities:', error);
  }
}

seedDatabase();