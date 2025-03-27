// Feed Item Types
export interface FeedItem {
  id: string;
  agent: string;
  agentInitials: string;
  timestamp: string;
  message: string;
  type: 'standard' | 'alert' | 'encrypted';
  progress?: number;
  actions?: Array<{
    id: string;
    label: string;
  }>;
  reference?: string;
}

// System Metrics
export interface SystemMetrics {
  cpu: number;
  memory: number;
  apiResponse: number;
  network: number;
}

// Team Member Status
export interface TeamMember {
  id: string;
  name: string;
  status: 'active' | 'deep-recon' | 'offline';
}

// Mission Objectives
export interface MissionObjective {
  id: string;
  title: string;
  description: string;
  type: 'security' | 'server' | 'critical' | 'standard';
  progress: number;
  level: number;
  deadline: string;
  isCompleted: boolean;
}

// Situational Map
export interface MapNode {
  id: string;
  name: string;
  type: 'standard' | 'warning' | 'alert';
  x: number;
  y: number;
  size: number;
}

export interface MapConnection {
  sourceId: string;
  targetId: string;
  type: 'standard' | 'warning' | 'alert';
}

export interface SituationalMapData {
  nodes: MapNode[];
  connections: MapConnection[];
}

// Communications
export interface Message {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
  encrypted: boolean;
  isFromCurrentUser: boolean;
}

// WebSocket Message Types
export interface WebSocketMessage {
  type: string;
  [key: string]: any;
}
