import { http, HttpResponse } from 'msw';
import { TeamMember, User, OperationLog, Objective, Message } from '@shared/schema';

// Mock data for testing
const mockUser: User = {
  id: 1,
  username: 'admin',
  password: 'hashed_password',
  accessCode: 'ADMIN123',
  role: 'Administrator'
};

const mockTeamMembers: TeamMember[] = [
  {
    id: 1,
    userId: 1,
    role: 'Administrator',
    status: 'active',
    initials: 'AD',
    color: '#4caf50',
    codeName: 'Alpha',
    clearanceLevel: 'LEVEL_5',
    specialization: 'Oversight',
    fieldExperience: 10,
    activeDeployment: false
  }
];

const mockOperationLogs: OperationLog[] = [
  {
    id: 1,
    operatorId: 1,
    timestamp: new Date(),
    message: 'System started',
    isAlert: false
  }
];

const mockObjectives: Objective[] = [
  {
    id: 1,
    description: 'Monitor pipeline systems',
    progress: 75,
    priority: 'HIGH',
    assignedToId: 1
  }
];

const mockMessages: Message[] = [
  {
    id: 1,
    senderId: 1,
    content: 'Team briefing scheduled for 1500 hours',
    timestamp: new Date(),
    isClassified: false
  }
];

// Define handlers for API mocking
export const handlers = [
  // Auth endpoints
  http.post('/api/auth/login', () => {
    return HttpResponse.json({
      id: mockUser.id,
      username: mockUser.username,
      role: mockUser.role
    });
  }),

  http.get('/api/auth/check', () => {
    return HttpResponse.json({
      authenticated: true,
      user: {
        id: mockUser.id,
        username: mockUser.username,
        role: mockUser.role
      }
    });
  }),

  // Team endpoints
  http.get('/api/team', () => {
    return HttpResponse.json(mockTeamMembers);
  }),

  // Operation logs
  http.get('/api/operations', () => {
    return HttpResponse.json(mockOperationLogs);
  }),

  // Objectives
  http.get('/api/objectives', () => {
    return HttpResponse.json(mockObjectives);
  }),

  // Messages
  http.get('/api/messages', () => {
    return HttpResponse.json(mockMessages);
  }),

  // Metrics
  http.get('/api/metrics', () => {
    return HttpResponse.json({
      cpuLoad: 35,
      apiResponse: 200,
      serviceHealth: {
        database: 'healthy',
        api: 'healthy',
        cache: 'degraded'
      }
    });
  })
];