/**
 * Quick auth test script
 */
const fetch = require('node-fetch');

async function testLogin(accessCode) {
  try {
    console.log(`Testing login with access code: ${accessCode}`);
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ accessCode }),
      redirect: 'manual' // Don't follow redirects
    });
    
    console.log(`Status: ${response.status}`);
    console.log(`StatusText: ${response.statusText}`);
    
    if (response.status >= 300 && response.status < 400) {
      console.log(`Redirect URL: ${response.headers.get('location')}`);
      return { redirected: true, url: response.headers.get('location') };
    }
    
    const data = await response.text();
    try {
      return JSON.parse(data);
    } catch (e) {
      return { text: data };
    }
  } catch (error) {
    console.error(`Error testing login: ${error.message}`);
    return { error: error.message };
  }
}

async function runTests() {
  console.log('==== TESTING INVALID ACCESS CODE ====');
  const invalidResult = await testLogin('1234');
  console.log('Result:', invalidResult);
  
  console.log('\n==== TESTING VALID ACCESS CODE ====');
  const validResult = await testLogin('4323');
  console.log('Result:', validResult);
}

runTests().catch(console.error);
