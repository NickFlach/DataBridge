/**
 * Test script for the Nigel Agent MCP/OCP hybrid architecture
 * 
 * This script tests the Model Context Protocol and Operational Command Protocol
 * by simulating user queries in different contexts and verifying the responses.
 */

import { nigelAgent } from '../server/agent';
import { pool } from '../server/db';
import { storage } from '../server/storage';

// Mock user and team member for testing
const mockUserId = 999;

// Function to setup test environment
async function setupTestEnvironment() {
  try {
    // Check if test user exists
    const existingUser = await storage.getUser(mockUserId);
    
    if (!existingUser) {
      console.log('Creating test user and team member for agent testing...');
      
      // Create test user directly using SQL query to bypass schema constraints
      await pool.query(`
        INSERT INTO users (id, username, password, access_code, role) 
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (id) DO NOTHING
      `, [mockUserId, 'test-agent', 'test-password', 'ABC123', 'administrator']);
      
      // Create test team member
      await pool.query(`
        INSERT INTO team_members (user_id, role, status, initials, color, code_name, clearance_level, specialization, field_experience, active_deployment)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO NOTHING
      `, [mockUserId, 'field operative', 'active', 'TS', '#ff0000', 'Phoenix', 'TOP_SECRET', 'Tactical Intelligence', 7, true]);
      
      console.log('Created test user and team member for agent testing');
    } else {
      console.log('Test user already exists, using existing user');
    }
  } catch (error) {
    console.error('Error setting up test environment:', error);
    throw error; // Re-throw to properly handle in the test
  }
}

async function testAgentContexts() {
  console.log('====================================================================');
  console.log('TESTING NIGEL AGENT MCP/OCP HYBRID ARCHITECTURE');
  console.log('====================================================================');
  
  try {
    // First set up our test environment
    await setupTestEnvironment();
    
    // Test operations context
    console.log('\n\n[TESTING OPERATIONS CONTEXT]');
    const operationsQuery = 'What is the current status of our field operations?';
    console.log(`Query: "${operationsQuery}"`);
    
    const operationsResponse = await nigelAgent.processQuery(
      operationsQuery,
      mockUserId,
      'operations'
    );
    
    console.log('Response:');
    console.log(operationsResponse);
    
    // Test career context
    console.log('\n\n[TESTING CAREER CONTEXT]');
    const careerQuery = 'What are my development options for career advancement?';
    console.log(`Query: "${careerQuery}"`);
    
    const careerResponse = await nigelAgent.processQuery(
      careerQuery,
      mockUserId,
      'career'
    );
    
    console.log('Response:');
    console.log(careerResponse);
    
    // Test technical context
    console.log('\n\n[TESTING TECHNICAL CONTEXT]');
    const technicalQuery = 'What is the status of our security systems?';
    console.log(`Query: "${technicalQuery}"`);
    
    const technicalResponse = await nigelAgent.processQuery(
      technicalQuery,
      mockUserId,
      'technical'
    );
    
    console.log('Response:');
    console.log(technicalResponse);
    
    // Test context detection
    console.log('\n\n[TESTING CONTEXT DETECTION]');
    
    const testQueries = [
      'Brief me on the latest mission updates',
      'I need technical support with my network connection',
      'How am I progressing with my professional development?',
      'What is our current threat level?',
      'Can you help me troubleshoot a system error?',
      'What training should I focus on next?'
    ];
    
    for (const query of testQueries) {
      console.log(`\nQuery: "${query}"`);
      
      // This will use auto-detected context
      const response = await nigelAgent.processQuery(
        query, 
        mockUserId
      );
      
      console.log(`Response: ${response.substring(0, 100)}...`);
    }
    
  } catch (error) {
    console.error('Error testing agent contexts:', error);
  } finally {
    // Close database connection
    await pool.end();
    console.log('\n\nTest complete. Database connection closed.');
  }
}

// Run the test
testAgentContexts();