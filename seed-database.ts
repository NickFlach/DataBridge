import { pool } from './server/db';

console.log('Seeding database with initial data...');

async function seedDatabase() {
  try {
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
    
    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    // Close the connection pool
    await pool.end();
    process.exit(0);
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

seedDatabase();