/**
 * Test Script for Simplified Authentication System
 * 
 * This script tests the simplified authentication system with codename and PIN.
 * It verifies:
 * 1. Login with valid PIN
 * 2. Login attempt with invalid PIN
 * 3. Honeypot trap detection
 */

import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:5000';

// Test valid login with PIN
async function testValidLogin() {
  console.log('\n--- Testing Valid Login with PIN 4323 ---');
  try {
    const response = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ accessCode: '4323' }),
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ PASS: Successfully logged in with PIN');
      console.log(`User data received: ${JSON.stringify(data)}`);
    } else {
      console.log('❌ FAIL: Login with valid PIN failed');
      console.log(`Error: ${data.message}`);
    }
  } catch (error) {
    console.error('❌ FAIL: Error during valid login test:', error);
  }
}

// Test invalid login attempt
async function testInvalidLogin() {
  console.log('\n--- Testing Invalid Login with wrong PIN ---');
  try {
    const response = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ accessCode: '0000' }),
    });

    const data = await response.json();
    
    if (!response.ok && response.status === 401) {
      console.log('✅ PASS: Correctly rejected invalid PIN');
      console.log(`Error message: ${data.message}`);
    } else {
      console.log('❌ FAIL: System did not properly reject invalid PIN');
      console.log(`Unexpected response: ${JSON.stringify(data)}`);
    }
  } catch (error) {
    console.error('❌ FAIL: Error during invalid login test:', error);
  }
}

// Test honeypot trap detection
async function testHoneypotTrap() {
  console.log('\n--- Testing Honeypot Trap Detection ---');
  try {
    // Try to access a honeypot trap route
    const response = await fetch(`${BASE_URL}/admin`, {
      method: 'GET',
    });

    // Check for an HTML response with status 200 (fake admin panel)
    const responseText = await response.text();
    
    if (response.status === 200 && responseText.includes('login')) {
      console.log('✅ PASS: Honeypot trap detected and responded with fake admin panel');
    } else {
      console.log('❌ FAIL: Honeypot trap not detected or not working properly');
      console.log(`Response status: ${response.status}`);
    }
  } catch (error) {
    console.error('❌ FAIL: Error during honeypot trap test:', error);
  }
}

// Run all the tests
async function runTests() {
  console.log('📋 SECURITY SYSTEM TEST SUITE');
  console.log('==============================');
  
  await testValidLogin();
  await testInvalidLogin();
  await testHoneypotTrap();
  
  console.log('\n==============================');
  console.log('🔐 Security Testing Complete');
}

runTests().catch(error => {
  console.error('Test execution failed:', error);
});
