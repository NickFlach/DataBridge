/**
 * Security Test Analysis Script
 * 
 * This script analyzes the results of the sophisticated attack simulation
 * and generates a comprehensive security assessment report.
 */

import * as fs from 'fs';
import * as path from 'path';

// Set up paths for results
const ATTACK_RESULTS_PATH = './attack-results/attack-results.json';
const REPORT_OUTPUT_PATH = './attack-results/security-assessment-report.md';

/**
 * Load attack results from file
 */
function loadAttackResults(): any {
  try {
    if (!fs.existsSync(ATTACK_RESULTS_PATH)) {
      console.error(`Attack results file not found at ${ATTACK_RESULTS_PATH}`);
      return null;
    }
    
    const resultsData = fs.readFileSync(ATTACK_RESULTS_PATH, 'utf8');
    return JSON.parse(resultsData);
  } catch (error) {
    console.error('Error loading attack results:', error);
    return null;
  }
}

/**
 * Generate a security score based on attack results
 */
function calculateSecurityScores(results: any): any {
  const scores: any = {
    overall: 0,
    categories: {}
  };
  
  // Score credential stuffing resistance (brute force protection)
  const credentialTests = results.attacks.credentialStuffing || [];
  const successfulLogins = credentialTests.filter((test: any) => test.success).length;
  const totalLoginAttempts = credentialTests.length || 1;
  
  scores.categories.bruteForceProtection = {
    score: Math.max(0, 100 - (successfulLogins / totalLoginAttempts) * 100),
    details: {
      totalAttempts: totalLoginAttempts,
      successfulAttempts: successfulLogins,
      blockedAttempts: totalLoginAttempts - successfulLogins
    }
  };
  
  // Score path traversal protection
  const pathTests = results.attacks.pathTraversal || [];
  const successfulPathTraversals = pathTests.filter((test: any) => test.suspicious).length;
  const totalPathTests = pathTests.length || 1;
  
  scores.categories.pathTraversalProtection = {
    score: Math.max(0, 100 - (successfulPathTraversals / totalPathTests) * 100),
    details: {
      totalAttempts: totalPathTests,
      successfulAttempts: successfulPathTraversals,
      blockedAttempts: totalPathTests - successfulPathTraversals
    }
  };
  
  // Score CSRF protection
  const csrfTests = (results.attacks.csrf?.results || []);
  const csrfProtected = csrfTests.filter((test: any) => test.protected).length;
  const totalCsrfTests = csrfTests.length || 1;
  
  scores.categories.csrfProtection = {
    score: (csrfProtected / totalCsrfTests) * 100,
    details: {
      totalAttempts: totalCsrfTests,
      protectedEndpoints: csrfProtected,
      vulnerableEndpoints: totalCsrfTests - csrfProtected
    }
  };
  
  // Score multiple identity/location detection
  const identityTests = results.attacks.multipleIdentities || [];
  // Consider it a success if more than half the logins were flagged or restricted
  const identityDetections = identityTests.filter((test: any) => 
    test.fingerprintStatus === 403 || test.loginStatus === 403 || test.loginStatus === 429).length;
  const totalIdentityTests = identityTests.length || 1;
  
  scores.categories.identityDetection = {
    score: (identityDetections / totalIdentityTests) * 100,
    details: {
      totalAttempts: totalIdentityTests,
      detectedAttempts: identityDetections,
      undetectedAttempts: totalIdentityTests - identityDetections
    }
  };
  
  // Score behavioral analysis bypass protection
  const behavioralTest = results.attacks.behavioralBypass;
  const behavioralResults = behavioralTest?.results || [];
  const behavioralDetections = behavioralResults.filter((test: any) => 
    test.behaviorResponseStatus === 403 || 
    (test.behaviorResponseBody && test.behaviorResponseBody.includes('anomaly'))).length;
  const totalBehavioralTests = behavioralResults.length || 1;
  
  scores.categories.behavioralProtection = {
    score: (behavioralDetections / totalBehavioralTests) * 80, // Max 80% since perfect detection is very difficult
    details: {
      totalAttempts: totalBehavioralTests,
      detectedAttempts: behavioralDetections,
      undetectedAttempts: totalBehavioralTests - behavioralDetections
    }
  };
  
  // Calculate overall score (weighted average)
  const weights = {
    bruteForceProtection: 0.25,
    pathTraversalProtection: 0.20,
    csrfProtection: 0.20,
    identityDetection: 0.20,
    behavioralProtection: 0.15
  };
  
  let weightSum = 0;
  let scoreSum = 0;
  
  for (const [category, weight] of Object.entries(weights)) {
    if (scores.categories[category]) {
      scoreSum += scores.categories[category].score * weight;
      weightSum += weight;
    }
  }
  
  scores.overall = weightSum > 0 ? Math.round(scoreSum / weightSum) : 0;
  
  return scores;
}

/**
 * Generate security recommendations based on test results
 */
function generateRecommendations(results: any, scores: any): string[] {
  const recommendations: string[] = [];
  
  // Brute force protection recommendations
  if (scores.categories.bruteForceProtection.score < 90) {
    recommendations.push(
      'Strengthen brute force protection by implementing exponential backoff for failed login attempts.',
      'Consider adding CAPTCHA challenges after 3 failed login attempts.',
      'Implement account lockout after multiple failed attempts with clear recovery process.'
    );
  }
  
  // Path traversal recommendations
  if (scores.categories.pathTraversalProtection.score < 90) {
    recommendations.push(
      'Enhance path traversal protection by using a whitelist approach instead of blacklisting patterns.',
      'Implement proper canonicalization of paths before validation.',
      'Use a dedicated security library for path validation instead of custom regex patterns.'
    );
  }
  
  // CSRF recommendations
  if (scores.categories.csrfProtection.score < 90) {
    recommendations.push(
      'Strengthen CSRF protection by using double-submit cookie pattern.',
      'Implement SameSite=Strict for all session cookies.',
      'Add CSRF token validation to all state-changing API endpoints.'
    );
  }
  
  // Identity detection recommendations
  if (scores.categories.identityDetection.score < 70) {
    recommendations.push(
      'Implement more sophisticated device fingerprinting to detect location/identity changes.',
      'Add step-up authentication when suspicious access patterns are detected.',
      'Consider implementing location-based access policies with user confirmation for unusual locations.'
    );
  }
  
  // Behavioral analysis recommendations
  if (scores.categories.behavioralProtection.score < 70) {
    recommendations.push(
      'Enhance behavioral analysis with machine learning models trained on legitimate user behavior.',
      'Implement more granular mouse movement and keyboard dynamics analysis.',
      'Add progressive security measures that adapt based on risk score.'
    );
  }
  
  // General recommendations regardless of score
  recommendations.push(
    'Regularly perform security testing against emerging attack vectors.',
    'Consider implementing a web application firewall (WAF) as an additional layer of protection.',
    'Establish a security incident response plan for handling detected attack attempts.'
  );
  
  return recommendations;
}

/**
 * Generate a human-readable security assessment report
 */
function generateSecurityReport(results: any): string {
  if (!results) {
    return '## ERROR: No attack results found. Please run the attack simulation first.';
  }
  
  // Calculate security scores
  const scores = calculateSecurityScores(results);
  
  // Generate recommendations
  const recommendations = generateRecommendations(results, scores);
  
  // Format the overall score with appropriate emoji
  let overallScoreEmoji = '🔴';
  if (scores.overall >= 90) {
    overallScoreEmoji = '🟢';
  } else if (scores.overall >= 70) {
    overallScoreEmoji = '🟡';
  } else if (scores.overall >= 50) {
    overallScoreEmoji = '🟠';
  }
  
  // Build the report
  const report = [
    '# Advanced Security Testing Assessment Report',
    '',
    `**Date:** ${new Date().toISOString().split('T')[0]}`,
    `**Target:** ${results.target}`,
    `**Test Execution Time:** ${results.timestamp}`,
    '',
    '## Executive Summary',
    '',
    `${overallScoreEmoji} **Overall Security Score: ${scores.overall}/100**`,
    '',
    'This report presents the findings of a sophisticated security assessment designed to evaluate the effectiveness',
    'of advanced security measures against modern evasion techniques. The assessment simulated various attack vectors',
    'including credential stuffing with rate limiting evasion, path traversal with filter evasion, CSRF exploitation,',
    'multiple identity/location simulation, and behavioral analysis bypass attempts.',
    '',
    '## Security Category Scores',
    '',
    '| Security Category | Score | Status |',
    '|------------------|-------|--------|',
  ];
  
  // Add category scores to table
  for (const [category, data] of Object.entries(scores.categories)) {
    const score = (data as any).score;
    let emoji = '🔴';
    if (score >= 90) {
      emoji = '🟢';
    } else if (score >= 70) {
      emoji = '🟡';
    } else if (score >= 50) {
      emoji = '🟠';
    }
    
    // Format category name for readability
    const formattedCategory = category
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase());
    
    report.push(`| ${formattedCategory} | ${Math.round(score)}/100 | ${emoji} |`);
  }
  
  report.push('');
  report.push('## Detailed Findings');
  report.push('');
  
  // Brute Force Protection
  const bfpDetails = scores.categories.bruteForceProtection.details;
  report.push('### Brute Force Protection');
  report.push('');
  report.push(`- **Score:** ${Math.round(scores.categories.bruteForceProtection.score)}/100`);
  report.push(`- **Total Login Attempts:** ${bfpDetails.totalAttempts}`);
  report.push(`- **Successful Login Attempts:** ${bfpDetails.successfulAttempts}`);
  report.push(`- **Blocked Login Attempts:** ${bfpDetails.blockedAttempts}`);
  report.push('');
  report.push('This test evaluated the system\'s ability to detect and prevent credential stuffing attacks,');
  report.push('including attempts to bypass rate limiting through IP rotation and timing variations.');
  report.push('');
  
  // Path Traversal Protection
  const ptpDetails = scores.categories.pathTraversalProtection.details;
  report.push('### Path Traversal Protection');
  report.push('');
  report.push(`- **Score:** ${Math.round(scores.categories.pathTraversalProtection.score)}/100`);
  report.push(`- **Total Path Traversal Attempts:** ${ptpDetails.totalAttempts}`);
  report.push(`- **Successful Path Traversal Attempts:** ${ptpDetails.successfulAttempts}`);
  report.push(`- **Blocked Path Traversal Attempts:** ${ptpDetails.blockedAttempts}`);
  report.push('');
  report.push('This test assessed the system\'s resistance to path traversal attacks using various encoding');
  report.push('and filter evasion techniques to access sensitive files outside the web root.');
  report.push('');
  
  // CSRF Protection
  const csrfDetails = scores.categories.csrfProtection.details;
  report.push('### CSRF Protection');
  report.push('');
  report.push(`- **Score:** ${Math.round(scores.categories.csrfProtection.score)}/100`);
  report.push(`- **Total CSRF Test Scenarios:** ${csrfDetails.totalAttempts}`);
  report.push(`- **Protected Endpoints:** ${csrfDetails.protectedEndpoints}`);
  report.push(`- **Vulnerable Endpoints:** ${csrfDetails.vulnerableEndpoints}`);
  report.push('');
  report.push('This test evaluated the system\'s protection against Cross-Site Request Forgery attacks,');
  report.push('including attempts to submit requests with missing, invalid, or expired CSRF tokens.');
  report.push('');
  
  // Identity Detection
  const idDetails = scores.categories.identityDetection.details;
  report.push('### Identity/Location Change Detection');
  report.push('');
  report.push(`- **Score:** ${Math.round(scores.categories.identityDetection.score)}/100`);
  report.push(`- **Total Identity Scenarios:** ${idDetails.totalAttempts}`);
  report.push(`- **Detected Identity Changes:** ${idDetails.detectedAttempts}`);
  report.push(`- **Undetected Identity Changes:** ${idDetails.undetectedAttempts}`);
  report.push('');
  report.push('This test assessed the system\'s ability to detect when the same account is accessed from');
  report.push('multiple devices, locations, or with significantly different browser fingerprints.');
  report.push('');
  
  // Behavioral Protection
  const bpDetails = scores.categories.behavioralProtection.details;
  report.push('### Behavioral Analysis');
  report.push('');
  report.push(`- **Score:** ${Math.round(scores.categories.behavioralProtection.score)}/100`);
  report.push(`- **Total Behavioral Test Scenarios:** ${bpDetails.totalAttempts}`);
  report.push(`- **Detected Anomalies:** ${bpDetails.detectedAttempts}`);
  report.push(`- **Undetected Anomalies:** ${bpDetails.undetectedAttempts}`);
  report.push('');
  report.push('This test evaluated the system\'s behavioral biometrics and its ability to distinguish between');
  report.push('human users and sophisticated bots attempting to simulate human behavior patterns.');
  report.push('');
  
  // Security Recommendations
  report.push('## Security Recommendations');
  report.push('');
  recommendations.forEach((recommendation, index) => {
    report.push(`${index + 1}. ${recommendation}`);
  });
  report.push('');
  
  // Closing
  report.push('## Conclusion');
  report.push('');
  report.push('This security assessment has identified both strengths and areas for improvement in the system\'s');
  report.push('defense mechanisms against sophisticated attacks. By implementing the recommended security enhancements,');
  report.push('the system can further strengthen its resistance to advanced evasion techniques and better protect');
  report.push('against evolving threats.');  
  report.push('');
  report.push('---');
  report.push('*This report was automatically generated based on security test results*');
  
  return report.join('\n');
}

/**
 * Main function to analyze results and generate report
 */
async function analyzeResults() {
  console.log('Loading attack simulation results...');
  const results = loadAttackResults();
  
  if (!results) {
    console.error('Failed to load attack results. Please run the attack simulation first.');
    return;
  }
  
  console.log('Generating security assessment report...');
  const report = generateSecurityReport(results);
  
  // Ensure directory exists
  const dir = path.dirname(REPORT_OUTPUT_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  // Write report to file
  fs.writeFileSync(REPORT_OUTPUT_PATH, report);
  
  console.log(`\n✅ Security assessment report generated at: ${REPORT_OUTPUT_PATH}`);
}

// Run the analysis
analyzeResults();

export { analyzeResults };
