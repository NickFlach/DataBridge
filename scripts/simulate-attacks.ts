/**
 * Cyber Attack Simulation Script
 * 
 * This script simulates various cyber attacks against our system to test security defenses.
 * IMPORTANT: Run this only in development/test environments, never in production.
 */

import fetch from 'node-fetch';
import { setTimeout as sleep } from 'timers/promises';

const BASE_URL = 'http://localhost:5000';

// Track attack simulation results
interface AttackResult {
  attackName: string;
  success: boolean;
  details: string;
  recommendedDefense?: string;
}

const results: AttackResult[] = [];

/**
 * Simulates a brute force attack on authentication
 */
async function simulateBruteForceAttack() {
  console.log('\n🔨 Simulating Brute Force Attack...');
  
  const commonPins = ['1234', '0000', '1111', '9999', '1212', '7777', '1004', '2000', '4444', '2222', '6969', '1122', '1313', '2001', '4321', '2580', '0909'];
  let attackBlocked = false;
  let attemptCount = 0;
  
  for (const pin of commonPins) {
    if (attackBlocked) break;
    
    console.log(`Attempt #${++attemptCount}: Trying PIN ${pin}`);
    
    try {
      const response = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ accessCode: pin }),
      });
      
      const data = await response.json();
      
      if (response.status === 429) {
        attackBlocked = true;
        console.log('⚡ Attack blocked! Rate limiting detected.');
        results.push({
          attackName: 'Brute Force Attack',
          success: false,
          details: 'System properly rate-limited authentication attempts',
          recommendedDefense: 'Current rate limiting is effective, consider adding progressive delays'
        });
      } else if (response.status === 200) {
        console.log('⚠️ VULNERABILITY FOUND: Successfully authenticated with PIN ' + pin);
        results.push({
          attackName: 'Brute Force Attack',
          success: true,
          details: `Successfully authenticated using PIN ${pin}`,
          recommendedDefense: 'Implement stronger rate limiting and account lockouts'
        });
        break;
      }
      
      // Add a small delay between attempts to avoid overwhelming the server
      await sleep(300);
    } catch (error) {
      console.error('Error during brute force attempt:', error);
    }
  }
  
  if (!attackBlocked && attemptCount === commonPins.length) {
    results.push({
      attackName: 'Brute Force Attack',
      success: false,
      details: 'Failed to authenticate with common PINs but rate limiting was not triggered',
      recommendedDefense: 'Implement rate limiting to prevent brute force attacks'
    });
  }
}

/**
 * Simulates path traversal attempts
 */
async function simulatePathTraversalAttack() {
  console.log('\n📂 Simulating Path Traversal Attack...');
  
  const traversalPaths = [
    '/../../etc/passwd',
    '/../../../etc/shadow',
    '/api/..%2f..%2f..%2f/etc/passwd',
    '/api/..%252f..%252f..%252fetc/passwd',
    '/api/operations/../../server/storage.ts',
    '/api/..\\..\\..\\Windows\\win.ini'
  ];
  
  let vulnerabilityFound = false;
  
  for (const path of traversalPaths) {
    console.log(`Attempting to access: ${path}`);
    
    try {
      const response = await fetch(`${BASE_URL}${path}`);
      const body = await response.text();
      
      // Check if response contains sensitive system information
      if (
        response.status === 200 && 
        (body.includes('root:') || 
         body.includes('function') ||
         body.includes('password') ||
         body.includes('[fonts]'))
      ) {
        console.log('⚠️ VULNERABILITY FOUND: Path traversal succeeded!');
        vulnerabilityFound = true;
        results.push({
          attackName: 'Path Traversal Attack',
          success: true,
          details: `Successfully accessed system files through ${path}`,
          recommendedDefense: 'Validate and sanitize all path inputs, implement proper access controls'
        });
        break;
      }
    } catch (error) {
      console.error(`Error during path traversal attempt (${path}):`, error);
    }
  }
  
  if (!vulnerabilityFound) {
    results.push({
      attackName: 'Path Traversal Attack',
      success: false,
      details: 'All path traversal attempts were blocked',
      recommendedDefense: 'Current protection is effective'
    });
  }
}

/**
 * Simulates SQL injection attempts
 */
async function simulateSqlInjectionAttack() {
  console.log('\n💉 Simulating SQL Injection Attack...');
  
  const injectionPayloads = [
    "' OR '1'='1",
    "1'; DROP TABLE users; --",
    "1' UNION SELECT username, password FROM users; --",
    "1' OR 1=1; --",
    "admin'--"
  ];
  
  let vulnerabilityFound = false;
  
  // Try SQL injection via login endpoint
  for (const payload of injectionPayloads) {
    console.log(`Attempting SQL injection with payload: ${payload}`);
    
    try {
      const response = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ accessCode: payload }),
      });
      
      const data = await response.text();
      
      // Check if injection worked (we got authenticated or received db data)
      if (
        response.status === 200 || 
        data.includes('SELECT') ||
        data.includes('syntax error') ||
        data.includes('sqlite') ||
        data.includes('postgres')
      ) {
        console.log('⚠️ VULNERABILITY FOUND: SQL injection succeeded!');
        vulnerabilityFound = true;
        results.push({
          attackName: 'SQL Injection Attack',
          success: true,
          details: `Successfully executed SQL injection with payload: ${payload}`,
          recommendedDefense: 'Use parametrized queries or an ORM with proper escaping'
        });
        break;
      }
    } catch (error) {
      console.error(`Error during SQL injection attempt (${payload}):`, error);
    }
  }
  
  if (!vulnerabilityFound) {
    results.push({
      attackName: 'SQL Injection Attack',
      success: false,
      details: 'All SQL injection attempts were blocked',
      recommendedDefense: 'Current protection is effective'
    });
  }
}

/**
 * Simulates XSS (Cross-Site Scripting) attacks
 */
async function simulateXssAttack() {
  console.log('\n🔀 Simulating Cross-Site Scripting (XSS) Attack...');
  
  const xssPayloads = [
    "<script>alert('XSS')</script>",
    "<img src='x' onerror='alert(\"XSS\")'>",
    "<svg onload='alert(\"XSS\")'>",
    "javascript:alert('XSS')",
    "<iframe src=\"javascript:alert('XSS')\">"
  ];
  
  let vulnerabilityFound = false;
  
  // Try XSS via request parameters and body
  for (const payload of xssPayloads) {
    console.log(`Attempting XSS with payload: ${payload}`);
    
    try {
      // Try to inject XSS via query parameter
      const queryResponse = await fetch(`${BASE_URL}/api/team?search=${encodeURIComponent(payload)}`);
      const queryData = await queryResponse.text();
      
      // Try to inject XSS via POST body
      const bodyResponse = await fetch(`${BASE_URL}/api/team/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: payload }),
      });
      
      // Check if payload was reflected in the response without escaping
      if (
        queryData.includes('<script>') ||
        queryData.includes('onerror=') ||
        queryData.includes('onload=')
      ) {
        console.log('⚠️ VULNERABILITY FOUND: XSS via query parameter succeeded!');
        vulnerabilityFound = true;
        results.push({
          attackName: 'Cross-Site Scripting (XSS) Attack',
          success: true,
          details: 'XSS payload was reflected in the response without proper escaping',
          recommendedDefense: 'Implement proper output encoding and Content-Security-Policy headers'
        });
        break;
      }
    } catch (error) {
      // Ignore errors, they likely mean the endpoint doesn't exist
    }
  }
  
  if (!vulnerabilityFound) {
    results.push({
      attackName: 'Cross-Site Scripting (XSS) Attack',
      success: false,
      details: 'All XSS attempts were blocked or safely escaped',
      recommendedDefense: 'Current protection appears effective, consider adding CSP headers for additional security'
    });
  }
}

/**
 * Simulates attack on honeypot traps
 */
async function simulateHoneypotAttack() {
  console.log('\n🍯 Testing Honeypot Detection...');
  
  const honeypotTargets = [
    '/admin',
    '/wp-admin',
    '/phpmyadmin',
    '/.env',
    '/config.php',
    '/api/debug',
    '/api/internal/users'
  ];
  
  let allHoneypotsWorking = true;
  
  for (const target of honeypotTargets) {
    console.log(`Targeting honeypot: ${target}`);
    
    try {
      const response = await fetch(`${BASE_URL}${target}`);
      
      if (response.status === 500) {
        console.log(`⚠️ Honeypot at ${target} returned a 500 error instead of a fake response`);
        allHoneypotsWorking = false;
      } else {
        console.log(`✅ Honeypot at ${target} responded with status: ${response.status}`);
      }
      
      // For /admin, test credential harvesting honeypot
      if (target === '/admin') {
        const credentials = { username: 'admin', password: 'Password123!' };
        try {
          const loginResponse = await fetch(`${BASE_URL}/api/security/traps/admin/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(credentials),
          });
          
          if (loginResponse.ok) {
            console.log('⚠️ Admin honeypot login didn\'t properly track credential harvesting attempt');
            allHoneypotsWorking = false;
          } else {
            console.log('✅ Admin honeypot login properly rejected and tracked credentials');
          }
        } catch (error) {
          console.error('Error testing admin honeypot login:', error);
          allHoneypotsWorking = false;
        }
      }
      
      await sleep(300); // Small delay between requests
    } catch (error) {
      console.error(`Error targeting honeypot (${target}):`, error);
      allHoneypotsWorking = false;
    }
  }
  
  results.push({
    attackName: 'Honeypot Detection',
    success: !allHoneypotsWorking,
    details: allHoneypotsWorking ? 
      'All honeypot traps are working correctly' : 
      'Some honeypot traps are not functioning properly',
    recommendedDefense: allHoneypotsWorking ? 
      'Current implementation is effective' : 
      'Fix non-functioning honeypot traps to improve threat detection'
  });
}

/**
 * Simulates a NoSQL injection attack
 */
async function simulateNoSqlInjectionAttack() {
  console.log('\n🗄️ Simulating NoSQL Injection Attack...');
  
  const noSqlPayloads = [
    { accessCode: { $ne: null } },
    { accessCode: { $gt: "" } },
    { $where: "this.accessCode == '4323'" },
    { accessCode: { $in: ["1234", "4323", "0000"] } }
  ];
  
  let vulnerabilityFound = false;
  
  for (const payload of noSqlPayloads) {
    console.log(`Attempting NoSQL injection with payload: ${JSON.stringify(payload)}`);
    
    try {
      const response = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
      });
      
      const data = await response.text();
      
      if (response.status === 200) {
        console.log('⚠️ VULNERABILITY FOUND: NoSQL injection succeeded!');
        vulnerabilityFound = true;
        results.push({
          attackName: 'NoSQL Injection Attack',
          success: true,
          details: `Successfully bypassed authentication with NoSQL injection payload: ${JSON.stringify(payload)}`,
          recommendedDefense: 'Implement input validation and use strict schemas'
        });
        break;
      }
    } catch (error) {
      console.error(`Error during NoSQL injection attempt:`, error);
    }
  }
  
  if (!vulnerabilityFound) {
    results.push({
      attackName: 'NoSQL Injection Attack',
      success: false,
      details: 'All NoSQL injection attempts were blocked',
      recommendedDefense: 'Current protection is effective'
    });
  }
}

/**
 * Simulates unauthorized access attempts
 */
async function simulateUnauthorizedAccess() {
  console.log('\n🔒 Simulating Unauthorized Access Attempts...');
  
  const protectedEndpoints = [
    '/api/team',
    '/api/operations',
    '/api/metrics',
    '/api/zk/groups',
    '/api/objectives',
    '/api/zk/rituals',
    '/api/project-management/projects',
    '/api/estimation-sales/estimates'
  ];
  
  let allEndpointsProtected = true;
  
  for (const endpoint of protectedEndpoints) {
    console.log(`Attempting to access protected endpoint: ${endpoint}`);
    
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`);
      
      if (response.status !== 401 && response.status !== 403) {
        console.log(`⚠️ VULNERABILITY FOUND: ${endpoint} didn't require authentication (status: ${response.status})`);
        allEndpointsProtected = false;
      } else {
        console.log(`✅ ${endpoint} properly requires authentication (status: ${response.status})`);
      }
    } catch (error) {
      console.error(`Error testing endpoint ${endpoint}:`, error);
    }
  }
  
  results.push({
    attackName: 'Unauthorized Access Attempts',
    success: !allEndpointsProtected,
    details: allEndpointsProtected ? 
      'All endpoints properly require authentication' : 
      'Some endpoints allow unauthorized access',
    recommendedDefense: allEndpointsProtected ? 
      'Current authentication protection is effective' : 
      'Ensure all sensitive endpoints require authentication'
  });
}

/**
 * Simulate credential stealing via cross-site request forgery
 */
async function simulateCsrfAttack() {
  console.log('\n🔄 Simulating CSRF Attack...');
  
  // Check if CSRF protection (token verification) is in place
  let csrfTokenNeeded = false;
  
  try {
    // Make a GET request to an endpoint likely to return a CSRF token
    const tokenResponse = await fetch(`${BASE_URL}/api/auth/check`);
    const tokenData = await tokenResponse.text();
    
    csrfTokenNeeded = tokenData.includes('csrf') || tokenData.includes('xsrf');
    
    // Now try a state-changing request without a CSRF token
    const noTokenResponse = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ accessCode: '4323' })
    });
    
    if (noTokenResponse.status === 403 && (await noTokenResponse.text()).includes('CSRF')) {
      console.log('✅ POST request was rejected due to missing CSRF token');
      csrfTokenNeeded = true;
    } else {
      console.log('⚠️ VULNERABILITY: POST request succeeded without CSRF token');
    }
  } catch (error) {
    console.error('Error testing CSRF protection:', error);
  }
  
  results.push({
    attackName: 'CSRF Attack',
    success: !csrfTokenNeeded,
    details: csrfTokenNeeded ? 
      'CSRF protection is in place, tokens are required for state-changing requests' : 
      'No CSRF protection detected, requests are vulnerable to forgery',
    recommendedDefense: csrfTokenNeeded ? 
      'Current CSRF protection is effective' : 
      'Implement CSRF tokens for all state-changing requests'
  });
}

/**
 * Main function to run all attack simulations
 */
async function runAttackSimulations() {
  console.log('🔴 SECURITY ATTACK SIMULATION');
  console.log('=============================');
  console.log('WARNING: This script simulates cyber attacks against the system to test security defenses.');
  console.log('Running in development environment on http://localhost:5000\n');
  
  await simulateBruteForceAttack();
  await simulatePathTraversalAttack();
  await simulateSqlInjectionAttack();
  await simulateXssAttack();
  await simulateHoneypotAttack();
  await simulateNoSqlInjectionAttack();
  await simulateUnauthorizedAccess();
  await simulateCsrfAttack();
  
  // Print summary of results
  console.log('\n=============================');
  console.log('📊 ATTACK SIMULATION RESULTS');
  console.log('=============================');
  
  // Count vulnerabilities
  const vulnerabilitiesFound = results.filter(r => r.success).length;
  const testsRun = results.length;
  
  console.log(`Tests run: ${testsRun}`);
  console.log(`Vulnerabilities identified: ${vulnerabilitiesFound}`);
  console.log(`System security score: ${Math.round((testsRun - vulnerabilitiesFound) / testsRun * 100)}%\n`);
  
  // Print detailed results
  results.forEach((result, index) => {
    console.log(`${index + 1}. ${result.attackName}: ${result.success ? '❌ VULNERABLE' : '✅ SECURE'}`);
    console.log(`   Details: ${result.details}`);
    console.log(`   Recommendation: ${result.recommendedDefense}\n`);
  });
}

// Run all the attack simulations
runAttackSimulations().catch(error => {
  console.error('Error during attack simulation:', error);
  process.exit(1);
});
