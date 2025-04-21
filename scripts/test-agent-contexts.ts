/**
 * Test script for the Nigel Agent Context Detection and Processing
 * 
 * This script simulates user queries in different contexts to test
 * the agent's ability to detect context and provide appropriate responses.
 */

import { processNigelQuery } from '../server/nigelService';
import { storage } from '../server/storage';
import { User, TeamMember } from '../shared/schema';
import { nigelAgent } from '../server/agent';

async function testAgentContexts() {
  // Preset user ID to test with
  let userId = 1;

  try {
    // Try to get a real user from the database
    const users = await storage.getAllUsers();
    if (users.length > 0) {
      userId = users[0].id;
      console.log(`Using existing user with ID: ${userId}`);
      
      // Get the matching team member
      const teamMember = await storage.getTeamMemberByUserId(userId);
      if (teamMember) {
        console.log(`Using existing team member: ${teamMember.codeName || 'ID:' + teamMember.id}`);
      }
    } else {
      console.log(`No users found in database. Using default ID: ${userId}`);
    }
  } catch (error) {
    console.warn('Could not fetch real users from database:', error);
    console.log(`Continuing with default user ID: ${userId}`);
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
  
  // First, test the direct context detection
  console.log('\n🔍 TESTING CONTEXT DETECTION DIRECTLY\n');
  
  for (const test of testQueries) {
    try {
      const detectedContext = await nigelAgent.detectQueryContext(test.query);
      console.log(`Query: "${test.query.substring(0, 50)}${test.query.length > 50 ? '...' : ''}"`);
      console.log(`Expected context: ${test.context}`);
      console.log(`Detected context: ${detectedContext}`);
      console.log(`✅ ${detectedContext === test.context ? 'MATCH' : '❌ MISMATCH'}`);
      console.log('-'.repeat(60));
    } catch (error) {
      console.error(`❌ ERROR: ${error.message || error}`);
    }
  }
  
  // Then, test the full query processing
  console.log('\n🔄 TESTING FULL QUERY PROCESSING\n');
  
  for (const test of testQueries) {
    console.log(`\n🔄 TESTING ${test.context.toUpperCase()} CONTEXT`);
    console.log(`📝 QUERY: "${test.query}"`);
    
    try {
      // Process the query using processNigelQuery from nigelService
      const response = await processNigelQuery(test.query, userId);
      
      console.log(`✅ RESPONSE RECEIVED (truncated):`);
      console.log(`${response.substring(0, 150)}${response.length > 150 ? '...' : ''}`);
    } catch (error) {
      console.error(`❌ ERROR: ${error.message || error}`);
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