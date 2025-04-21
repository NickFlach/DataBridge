/**
 * Test file for Agent integration
 * This file provides direct testing of agent functionality without authentication
 */

import { nigelAgent } from './agent/index';
import { User } from '../shared/schema';
import { processNigelQuery } from './nigelService';
import { storage } from './storage';

// Create a test user reference (we'll use an existing user)
const testUser = {
  id: 999,
  accessCode: 'TEST123',
  password: 'password',
  role: 'Administrator'
};

// Test queries for different contexts
const testQueries = [
  { query: "What is the status of our current field operations?", context: "operations" },
  { query: "How can I improve my career development?", context: "career" },
  { query: "I'm having a system error with the network configuration", context: "technical" },
  { query: "What's the current timeline for Project Alpha?", context: "project-management" },
  { query: "Can you give me a cost breakdown for the latest client estimate?", context: "estimation-sales" }
];

// Test context detection directly
async function testContextDetection() {
  console.log("\n===== TESTING CONTEXT DETECTION =====\n");
  
  for (const test of testQueries) {
    // Detect context using nigelAgent's internal logic
    const detectedContext = await nigelAgent.detectQueryContext(test.query);
    
    console.log(`Query: "${test.query}"`);
    console.log(`Expected context: ${test.context}`);
    console.log(`Detected context: ${detectedContext}`);
    console.log(`Match: ${detectedContext === test.context ? 'YES ✓' : 'NO ✗'}`);
    console.log('-----------------------------------');
  }
}

// Test query processing directly using nigelAgent - simplified to just one test
async function testQueryProcessing() {
  console.log("\n===== TESTING QUERY PROCESSING =====\n");
  
  // We'll use an existing user in the database instead of creating a test user
  try {
    // Try to get user with ID 1, which should exist based on our logs
    const existingUser = await storage.getUser(1);
    if (existingUser) {
      console.log("Using existing user for tests:", existingUser.id);
      testUser.id = existingUser.id; // Update our test user reference
    } else {
      console.log("No existing user found, will use the test user ID");
    }
  } catch (error) {
    console.error("Error checking for existing user:", error);
    // Continue anyway, we'll handle errors in the tests
  }
  
  // Just test the career context
  const careerQuery = "How can I improve my career development?";
  console.log(`\nProcessing query: "${careerQuery}"`);
  console.log(`Expected context: career`);
  
  try {
    // Detect context first
    const detectedContext = await nigelAgent.detectQueryContext(careerQuery);
    console.log(`Detected context: ${detectedContext}`);
    
    // Process the query directly with nigelAgent
    const response = await nigelAgent.processQuery(careerQuery, testUser.id);
    console.log(`Response: "${response.substring(0, 150)}..."`);
  } catch (error) {
    console.error(`Error processing query with nigelAgent: ${error instanceof Error ? error.message : String(error)}`);
  }
  
  console.log('-----------------------------------');
}

// Run all tests
async function runAllTests() {
  console.log("STARTING AGENT INTEGRATION TESTS");
  console.log("================================");
  
  try {
    await testContextDetection();
    await testQueryProcessing();
    
    console.log("\nTESTS COMPLETED");
  } catch (error) {
    console.error("TEST FAILURE:", error);
  }
}

// Export functions for use in other files
export { runAllTests, testContextDetection, testQueryProcessing };

// Execute tests immediately since this is an ES module
runAllTests().catch(console.error);