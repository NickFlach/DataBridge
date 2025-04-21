/**
 * Test file for Agent integration
 * This file provides direct testing of agent functionality without authentication
 */

import { nigelAgent } from './agent';
import { User } from '../shared/schema';
import { processNigelQuery } from './nigelService';
import { storage } from './storage';

// Create a test user
const testUser: User = {
  id: 999,
  username: 'testuser',
  password: 'password',
  role: 'Administrator',
  createdAt: new Date(),
  updatedAt: new Date()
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

// Test query processing directly using nigelAgent
async function testQueryProcessing() {
  console.log("\n===== TESTING QUERY PROCESSING =====\n");
  
  // First add the test user to storage to avoid database errors
  try {
    const existingUser = await storage.getUser(testUser.id);
    if (!existingUser) {
      await storage.addUser(testUser);
      console.log("Added test user to storage");
    }
  } catch (error) {
    console.error("Error setting up test user:", error);
    // Continue anyway, we'll handle errors in the tests
  }
  
  for (const test of testQueries) {
    console.log(`\nProcessing query: "${test.query}"`);
    console.log(`Expected context: ${test.context}`);
    
    try {
      // Process the query directly with nigelAgent
      const response = await nigelAgent.processQuery(test.query, testUser.id);
      console.log(`Response: "${response.substring(0, 150)}..."`);
    } catch (error) {
      console.error(`Error processing query with nigelAgent: ${error instanceof Error ? error.message : String(error)}`);
    }
    
    try {
      // Also test with the nigelService wrapper
      const serviceResponse = await processNigelQuery(test.query, testUser.id);
      console.log(`NigelService response: "${serviceResponse.substring(0, 150)}..."`);
    } catch (error) {
      console.error(`Error processing query with nigelService: ${error instanceof Error ? error.message : String(error)}`);
    }
    
    console.log('-----------------------------------');
  }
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

// Execute tests if run directly
if (require.main === module) {
  runAllTests().catch(console.error);
}