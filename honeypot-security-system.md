# Honeypot Security System Documentation

## Overview

The Honeypot Security System is an advanced deception-based security mechanism designed to detect, track, and analyze potential attackers. This system creates deliberate security traps (honeypots) that have no legitimate purpose in the application, so any access to these resources indicates potential malicious activity.

## Key Components

### 1. HoneypotService

The central service that manages honeypot traps throughout the application. This singleton service:

- Maintains a registry of honeypot paths
- Categorizes different types of honeypots
- Records access attempts
- Processes credentials submitted to honeypots
- Integrates with the SecurityMonitorService for threat tracking

### 2. Honeypot Middleware

An Express middleware that intercepts all incoming requests to check if they match known honeypot paths. When a honeypot is accessed, the middleware:

- Records the access attempt with detailed metadata
- Provides convincing fake error responses to keep attackers engaged
- Tracks credential harvesting attempts

### 3. Security Trap Routes

Special API endpoints that appear to provide access to sensitive information but actually function as security traps. These include:

- Mock admin login endpoints that capture credentials
- Fake debug endpoints that appear to expose internal information
- API endpoints that appear to accept API keys

### 4. Security Monitoring Dashboard Integration

All honeypot activity is integrated into the security monitoring dashboard, allowing security teams to:

- View real-time honeypot access attempts
- Track credential harvesting activity
- Monitor patterns of suspicious behavior
- Identify and block malicious IP addresses

## Types of Honeypots

### Authentication Traps

Paths: `/admin`, `/wp-admin`, `/phpmyadmin`

These traps present fake login forms to capture credential harvesting attempts. They return convincing but fake authentication errors to keep attackers engaged.

### Configuration Traps

Paths: `/.env`, `/config.php`

These traps appear to be sensitive configuration files. Any attempt to access these files indicates a potential attacker scanning for exposed configurations.

### API Traps

Paths: `/api/debug`, `/api/internal/users`

These traps appear to be internal API endpoints that would expose sensitive information. They help detect attackers attempting to discover and exploit API endpoints.

## Threat Classification

The system categorizes honeypot access into different threat types:

- `HONEYPOT_ACCESS`: General access to any honeypot trap
- `ADMIN_PAGE_ACCESS`: Specific access to admin-related honeypots
- `CREDENTIAL_HARVESTING`: Attempts to submit credentials to honeypot forms
- `API_KEY_HARVESTING`: Attempts to use API keys with honeypot endpoints
- `CANARY_TOKEN_TRIGGERED`: Special tokens that indicate data exfiltration attempts

## Implementation Details

### Honeypot Admin Page

The system serves a realistic but fake admin login page when `/admin` is accessed. This page:

- Appears to be a legitimate login form
- Records all login attempts
- Captures submitted credentials
- Always returns authentication errors
- Tracks user behavior on the page

### Threat Scoring

Access to honeypots is scored based on multiple factors:

- Path sensitivity (admin paths score higher than others)
- Type of interaction (credential submission scores higher than simple access)
- Pattern of access (repeated attempts score higher)
- Request metadata (suspicious user agents score higher)

## Security Response

When honeypot activity is detected, the system can:

- Log detailed information about the access attempt
- Flag the IP address for monitoring
- Automatically apply temporary blocks for high-threat activities
- Generate alerts for the security team
- Feed data into the AI-powered threat analysis system

## Testing the Honeypot System

> **IMPORTANT**: Only test the honeypot system in a controlled environment using designated testing accounts and IP addresses. Don't use production credentials or expose sensitive information during testing.

To verify the system works properly:

1. Access the honeypot paths (e.g., `/admin`, `/wp-admin`, etc.)
2. Submit fake credentials to the admin honeypot login form
3. Check the security monitoring dashboard to verify these accesses were recorded
4. Verify that detailed threat information is properly captured

## Integration with AI Security Analysis

All honeypot access data is fed into the AI-powered SecurityMonitorService, which provides:

- Pattern analysis across multiple access attempts
- Behavior classification to identify attack techniques
- Threat scoring to prioritize security responses
- Recommendations for security actions

## Maintenance and Updates

Regularly review and update the honeypot system to ensure it remains effective:

- Add new honeypot paths when new attack vectors are identified
- Update fake responses to remain convincing
- Adjust threat scoring based on emerging threats
- Calibrate automatic blocking thresholds based on false positive rates

## Privacy and Legal Considerations

- The honeypot system only collects data from suspicious activities targeting non-legitimate resources
- IP addresses and other identifying information are handled according to privacy policies
- Blocking mechanisms should be reviewed periodically to prevent legitimate users from being affected
