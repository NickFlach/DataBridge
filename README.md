# ESCO Automation Command Interface

A high-security intelligence team management dashboard designed for robust operational coordination and secure team communication, with enhanced authentication and streamlined user experience.

## Core Technologies

- TypeScript React frontend
- Express backend with WebSockets
- Advanced authentication mechanisms
- Secure role-based access control
- Dynamic team synchronization infrastructure
- PostgreSQL database with Drizzle ORM

## Development

### Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`

The application will be available at http://localhost:5000.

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