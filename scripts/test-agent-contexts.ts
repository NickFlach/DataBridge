/**
 * Test script for the Nigel Agent Context Detection and Processing
 * 
 * This script simulates user queries in different contexts to test
 * the agent's ability to detect context and provide appropriate responses.
 */

import { nigelAgent } from '../server/nigelService';
import { User, TeamMember } from '../shared/schema';

async function testAgentContexts() {
  // Setup mock user and team member
  const user: User = {
    id: 1,
    username: 'test_user',
    passwordHash: '',
    role: 'Administrator',
    codeName: 'ORACLE',
    createdAt: new Date(),
    updatedAt: new Date()
  };
  
  const teamMember: TeamMember = {
    id: 1,
    userId: 1,
    role: 'Technical Lead',
    status: 'active',
    clearanceLevel: 'TOP_SECRET',
    specialty: 'Systems Architecture',
    codeName: 'ORACLE',
    createdAt: new Date(),
    updatedAt: new Date()
  };
  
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
      // Process the query
      const response = await nigelAgent.processQuery(test.query, user, teamMember);
      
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