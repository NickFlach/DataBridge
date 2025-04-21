/**
 * Test script for the Nigel Agent Context Detection and Processing
 * 
 * This script simulates user queries in different contexts to test
 * the agent's ability to detect context and provide appropriate responses.
 */

import { processNigelQuery } from '../server/nigelService';
import { storage } from '../server/storage';
import { User, TeamMember } from '../shared/schema';

async function testAgentContexts() {
  // Get a real user from the database if possible
  let user: User | undefined;
  let teamMember: TeamMember | undefined;

  try {
    // Try to get a real user from the database
    const users = await storage.getAllUsers();
    if (users.length > 0) {
      user = users[0];
      console.log(`Using existing user: ${user.codeName || user.id}`);
      
      // Get the matching team member
      teamMember = await storage.getTeamMemberByUserId(user.id);
      if (teamMember) {
        console.log(`Using existing team member: ${teamMember.codeName || teamMember.id}`);
      }
    }
  } catch (error) {
    console.warn('Could not fetch real users from database:', error);
  }

  // If we couldn't get real data, create mock data
  if (!user) {
    console.log('Creating mock user and team member...');
    user = {
      id: 1,
      accessCode: 'TEST123',
      passwordHash: '',
      role: 'Administrator',
      codeName: 'ORACLE',
      createdAt: new Date(),
      updatedAt: new Date()
    } as User;
    
    teamMember = {
      id: 1,
      userId: 1,
      role: 'Technical Lead',
      status: 'active',
      clearanceLevel: 'TOP_SECRET',
      specialization: 'Systems Architecture',
      codeName: 'ORACLE',
      initials: 'ORA',
      color: '#FF0000',
      createdAt: new Date(),
      updatedAt: new Date()
    } as TeamMember;
  }
  
  // Test queries for different contexts
  const testQueries = [
    { 
      context: 'operations', 
      query: 'What is the status of our field operations?'
    },
    { 
      context: 'career', 
      query: 'What career development opportunities are available for me?'
    },
    { 
      context: 'technical', 
      query: 'The secure comms network is having issues. Can you diagnose the problem?'
    },
    { 
      context: 'project-management', 
      query: 'What is the timeline for the Alpha project? Are we on schedule?'
    },
    { 
      context: 'estimation-sales', 
      query: 'Can you provide a cost breakdown for the client proposal we\'re working on?'
    }
  ];
  
  // Process each query
  console.log('\n===== TESTING NIGEL AGENT CONTEXT DETECTION AND PROCESSING =====\n');
  
  for (const test of testQueries) {
    console.log(`\n🔄 TESTING ${test.context.toUpperCase()} CONTEXT`);
    console.log(`📝 QUERY: "${test.query}"`);
    
    try {
      // Process the query using processNigelQuery from nigelService
      const response = await processNigelQuery(test.query, user.id);
      
      console.log(`✅ RESPONSE RECEIVED (truncated):`);
      console.log(`${response.substring(0, 150)}${response.length > 150 ? '...' : ''}`);
    } catch (error) {
      console.error(`❌ ERROR: ${error.message}`);
    }
    
    console.log('\n' + '-'.repeat(60));
  }
  
  console.log('\n===== TEST COMPLETE =====');
}

// Run the tests
testAgentContexts()
  .then(() => {
    console.log('All tests completed successfully.');
    process.exit(0);
  })
  .catch(error => {
    console.error('Error running tests:', error);
    process.exit(1);
  });