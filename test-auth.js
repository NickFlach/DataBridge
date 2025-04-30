/**
 * Authentication Test Script
 * 
 * This script tests login functionality with the emergency access code.
 */

const fetch = require('node-fetch');

async function testLogin() {
  try {
    console.log('Testing login with emergency access code 4323...');
    
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        accessCode: '4323'
      })
    });
    
    const data = await response.json();
    console.log('Login response:', data);
    
    if (data.success || data.id) {
      console.log('✅ Login successful!');
    } else {
      console.log('❌ Login failed!');
    }
    
    return data;
  } catch (error) {
    console.error('Error during login test:', error);
  }
}

async function testAuthCheck() {
  try {
    console.log('\nTesting auth check endpoint...');
    
    const response = await fetch('http://localhost:5000/api/auth/check');
    const data = await response.json();
    
    console.log('Auth check response:', data);
    
    if (data.authenticated) {
      console.log('✅ User is authenticated!');
    } else {
      console.log('❌ User is not authenticated!');
    }
  } catch (error) {
    console.error('Error checking authentication:', error);
  }
}

async function testSkipAuthValidation() {
  try {
    console.log('\nTesting skip auth validation feature...');
    
    console.log('Setting SKIP_AUTH_VALIDATION=true environment variable would allow bypassing authentication');
    console.log('This can be done by adding it to the .env file or setting it in your environment');
    console.log('For security reasons, we recommend only enabling this in development environments');
  } catch (error) {
    console.error('Error testing skip auth validation:', error);
  }
}

// Run the tests
async function runTests() {
  console.log('======= AUTHENTICATION TEST SCRIPT =======');
  const loginData = await testLogin();
  
  if (loginData && (loginData.success || loginData.id)) {
    await testAuthCheck();
  }
  
  await testSkipAuthValidation();
  console.log('\n========================================');
}

runTests();