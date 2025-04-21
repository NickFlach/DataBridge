# ESCO Automation Command Interface

A high-security intelligence team management dashboard designed for robust operational coordination and secure team communication, with enhanced authentication and streamlined user experience. The platform features privacy-preserving engagement verification through zero-knowledge proofs and secure multi-context agent assistance.

## Core Technologies

- TypeScript React frontend with Shadcn UI
- Express backend with WebSockets for real-time updates
- Zero-Knowledge proof system for privacy-preserving verification
- Semaphore protocol for anonymous credential generation
- Advanced authentication mechanisms with threat detection
- Context-aware AI agent for secure collaboration assistance
- PostgreSQL database with Drizzle ORM

## Production and Development Environments

The system features different behavior in production and development environments to facilitate testing while ensuring security in production. See [Production Readiness Guide](docs/production-readiness.md) for complete details.

### Development Mode (NODE_ENV ≠ "production")
- **Deterministic identity generation**: Creates predictable identities for testing
- **Relaxed nullifier uniqueness**: Allows duplicate proofs for easier testing
- **Verbose logging**: Provides detailed debug information
- **Extended request timeouts**: Allows longer API response times

### Production Mode (NODE_ENV = "production")
- **Secure identity generation**: Creates cryptographically secure identities
- **Strict nullifier uniqueness**: Prevents replay attacks
- **Minimal logging**: Reduces information exposure
- **Optimized request handling**: Shorter API timeouts

## Development

### Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`

The application will be available at http://localhost:5000.

To test production mode locally:
```bash
NODE_ENV=production npm run dev
```

### Testing

We have a comprehensive testing suite using Vitest for both frontend and backend:

- Run all tests: `./scripts/test-all.sh`
- Run frontend tests: `./scripts/test-frontend.sh`
- Run backend tests: `./scripts/test-backend.sh`

### CI/CD Pipeline

Our CI/CD pipeline is implemented in GitHub Actions (see `.github/workflows/ci.yml`). The pipeline:

1. Runs on pushes to main and pull requests
2. Sets up a testing environment with PostgreSQL
3. Installs dependencies and checks types
4. Runs all backend and frontend tests

#### CI Pipeline Steps

- **Trigger Conditions**: Main branch pushes, PRs to main, manual triggers
- **Environment**: Ubuntu with Node.js 20.x and PostgreSQL
- **Process**: Checkout → Install dependencies → Type checking → Database setup → Test execution

#### Testing Strategy

- **Backend**: API endpoints, authentication, database interactions
- **Frontend**: Components, user interactions, state management, WebSockets

## Architecture

### Frontend

- React with TypeScript
- Context-based state management
- WebSocket for real-time communication
- Shadcn UI components
- Tailwind CSS for styling

### Backend

- Express server
- WebSocket for real-time updates
- Session-based authentication
- Role-based access control
- PostgreSQL with Drizzle ORM
- Environment-specific behavior detection
- Zero-Knowledge engagement verification

### Zero-Knowledge Privacy System

The Zero-Knowledge (ZK) verification system allows team members to prove engagement without revealing sensitive information:

1. **Identity Management**: Secure identity generation varies by environment
   - Development: Deterministic identities for consistent testing
   - Production: Cryptographically secure, unique identities

2. **Engagement Verification**: Team members can cryptographically prove participation without revealing:
   - Location data
   - Timing patterns
   - Behavioral signatures

3. **Nullifier Protection**: Prevents replay attacks and ensures proof uniqueness
   - Development: Relaxed for easier testing
   - Production: Strict enforcement for security

### Data Flow

1. Authentication via secure access codes
2. Real-time team status synchronization
3. Encrypted communications for sensitive data
4. Mission objective tracking and management
5. System vital monitoring and alerts

## Best Practices

- Write tests for all new features
- Run the test suite before committing changes
- Follow TypeScript type safety guidelines
- Use the existing component patterns
- Maintain clean, documented code