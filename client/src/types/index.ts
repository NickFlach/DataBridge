// User types
export interface User {
  id: number;
  username?: string; // Making username optional as we're moving to access codes
  accessCode?: string; // For internal use only, should never be displayed in UI
  role?: string;
  codeName?: string; // Reference to team member codeName
}

// System metrics types
export interface SystemMetrics {
  cpuLoad: number;
  apiResponse: number;
  serviceHealth: {
    overall: string;
    services: {
      db: number;
      api: number;
      web: number;
      [key: string]: number;
    }
  };
}

// Team member types
export interface TeamMember {
  id: number;
  userId: number;
  codeName: string;
  username?: string; // Making username optional as we're moving to codeName
  role: string;
  status: "active" | "focused" | "offline";
  initials: string;
  color: "phosphor" | "amber" | "static-dark";
}

// Operation log types
export interface LogEntry {
  id: number;
  operatorName: string;
  operatorInitials: string;
  timestamp: string;
  message: string;
  isAlert: boolean;
}

// Mission objective types
export interface Objective {
  id: number;
  description: string;
  progress: number;
  priority: string;
  assignedTo: string;
}

// Message types
export interface Message {
  id: number;
  senderId: number;
  senderName: string;
  senderInitials: string;
  senderColor: string;
  content: string;
  timestamp: Date;
  isClassified: boolean;
}

// WebSocket message types
export interface WebSocketMessage {
  type: "metrics" | "team" | "operation" | "objective" | "message" | "system" | "security" | "ping" | "pong" | "auth" | "auth_response" 
      | "map_update" | "project_update" | "map_selection" | "resource_update" | "estimation_update";
  data?: any;
  timestamp?: number | string;
  message?: string;
  success?: boolean;
  serverTime?: string;
  action?: string;
}
