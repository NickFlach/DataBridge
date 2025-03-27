import { users, type User, type InsertUser } from "@shared/schema";

// Simple type definitions for our app components - these are just for server-side use
// and don't need to match the schema.ts exactly

export type FeedItem = {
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
};

export type SystemMetrics = {
  cpu: number;
  memory: number;
  apiResponse: number;
  network: number;
};

export type TeamMember = {
  id: string;
  name: string;
  status: 'active' | 'deep-recon' | 'offline';
};

export type MissionObjective = {
  id: string;
  title: string;
  description: string;
  type: 'security' | 'server' | 'critical' | 'standard';
  progress: number;
  level: number;
  deadline: string;
  isCompleted: boolean;
};

export type MapNode = {
  id: string;
  name: string;
  type: 'standard' | 'warning' | 'alert';
  x: number;
  y: number;
  size: number;
};

export type MapConnection = {
  sourceId: string;
  targetId: string;
  type: 'standard' | 'warning' | 'alert';
};

export type Message = {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
  encrypted: boolean;
  isFromCurrentUser: boolean;
};

// Modify the interface with necessary CRUD methods 

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Feed items methods
  getFeedItems(): Promise<FeedItem[]>;
  generateRandomFeedItem(): FeedItem;
  processCommand(command: string): Promise<FeedItem>;
  processAction(actionId: string, feedItemId: string): Promise<FeedItem | null>;
  
  // Team members methods
  getTeamMembers(): Promise<TeamMember[]>;
  
  // Mission objectives methods
  getMissionObjectives(): Promise<MissionObjective[]>;
  createMissionObjective(objective: Partial<MissionObjective>): Promise<MissionObjective>;
  
  // Situational map methods
  getSituationalMap(): Promise<{ nodes: MapNode[], connections: MapConnection[] }>;
  
  // Messages methods
  getMessages(): Promise<Message[]>;
  createMessage(content: string, encrypted: boolean): Promise<Message>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private feedItems: FeedItem[];
  private teamMembers: TeamMember[];
  private missionObjectives: MissionObjective[];
  private mapNodes: MapNode[];
  private mapConnections: MapConnection[];
  private messages: Message[];
  currentId: number;

  constructor() {
    this.users = new Map();
    this.feedItems = [];
    this.teamMembers = [];
    this.missionObjectives = [];
    this.mapNodes = [];
    this.mapConnections = [];
    this.messages = [];
    this.currentId = 1;
    
    // Initialize with some sample data
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Add team members
    this.teamMembers = [
      { id: '1', name: 'Agent Harrison', status: 'active' },
      { id: '2', name: 'Dr. Miles', status: 'deep-recon' },
      { id: '3', name: 'Specialist Chen', status: 'active' },
      { id: '4', name: 'Analyst Patel', status: 'offline' },
      { id: '5', name: 'Field Op Rodriguez', status: 'active' }
    ];
    
    // Add feed items
    this.feedItems = [
      {
        id: '1',
        agent: 'System',
        agentInitials: 'SYS',
        timestamp: new Date().toISOString(),
        message: 'ESCO Nexus system initialized. Welcome, operator.',
        type: 'standard'
      },
      {
        id: '2',
        agent: 'Security',
        agentInitials: 'SEC',
        timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
        message: 'Detected unauthorized access attempt. Origin: 192.168.4.21',
        type: 'alert'
      },
      {
        id: '3',
        agent: 'Agent Harrison',
        agentInitials: 'AH',
        timestamp: new Date(Date.now() - 45 * 60000).toISOString(),
        message: 'Field report uploaded to secure server. Reference #A7X9-B2.',
        type: 'encrypted',
        reference: 'A7X9-B2'
      }
    ];
    
    // Add mission objectives
    this.missionObjectives = [
      {
        id: '1',
        title: 'System Security Audit',
        description: 'Review access logs and identify potential vulnerabilities.',
        type: 'security',
        progress: 68,
        level: 2,
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        isCompleted: false
      },
      {
        id: '2',
        title: 'Network Infrastructure Upgrade',
        description: 'Implement new encryption protocols across all nodes.',
        type: 'server',
        progress: 32,
        level: 3,
        deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        isCompleted: false
      },
      {
        id: '3',
        title: 'Data Breach Investigation',
        description: 'Identify source of recent data leak and secure compromised systems.',
        type: 'critical',
        progress: 15,
        level: 4,
        deadline: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
        isCompleted: false
      }
    ];
    
    // Add map nodes and connections
    this.mapNodes = [
      { id: '1', name: 'CENTRAL HUB', type: 'standard', x: 0.5, y: 0.5, size: 1.2 },
      { id: '2', name: 'SERVER ROOM', type: 'warning', x: 0.3, y: 0.7, size: 0.8 },
      { id: '3', name: 'SEC CHECKPOINT', type: 'standard', x: 0.65, y: 0.3, size: 1 },
      { id: '4', name: 'DATA CENTER', type: 'standard', x: 0.8, y: 0.6, size: 1 },
      { id: '5', name: 'BREACH POINT', type: 'alert', x: 0.2, y: 0.3, size: 0.7 }
    ];
    
    this.mapConnections = [
      { sourceId: '1', targetId: '2', type: 'standard' },
      { sourceId: '1', targetId: '3', type: 'standard' },
      { sourceId: '1', targetId: '4', type: 'standard' },
      { sourceId: '5', targetId: '1', type: 'alert' },
      { sourceId: '2', targetId: '4', type: 'warning' }
    ];
    
    // Add messages
    this.messages = [
      {
        id: '1',
        sender: 'System',
        content: 'Secure channel established.',
        timestamp: new Date().toISOString(),
        encrypted: false,
        isFromCurrentUser: false
      },
      {
        id: '2',
        sender: 'Agent Harrison',
        content: 'Team, I need you to review the new security protocols.',
        timestamp: new Date(Date.now() - 20 * 60000).toISOString(),
        encrypted: false,
        isFromCurrentUser: false
      },
      {
        id: '3',
        sender: 'You',
        content: 'Acknowledged. Any specific concerns?',
        timestamp: new Date(Date.now() - 18 * 60000).toISOString(),
        encrypted: false,
        isFromCurrentUser: true
      },
      {
        id: '4',
        sender: 'Agent Harrison',
        content: 'Potential vulnerability in sector 7. Details classified.',
        timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
        encrypted: true,
        isFromCurrentUser: false
      }
    ];
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const now = new Date();
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: now, 
      status: insertUser.status || 'offline' 
    };
    this.users.set(id, user);
    return user;
  }
  
  async getFeedItems(): Promise<FeedItem[]> {
    return [...this.feedItems].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }
  
  generateRandomFeedItem(): FeedItem {
    const agents = [
      { name: 'System', initials: 'SYS' },
      { name: 'Security', initials: 'SEC' },
      { name: 'Network', initials: 'NET' },
      { name: 'Agent Harrison', initials: 'AH' },
      { name: 'Dr. Miles', initials: 'DM' }
    ];
    
    const messages = [
      { text: 'Routine security scan completed. No issues detected.', type: 'standard' },
      { text: 'Network packet analysis shows unusual traffic patterns.', type: 'standard' },
      { text: 'Unauthorized access attempt blocked. IP logged for investigation.', type: 'alert' },
      { text: 'New field data received from remote sensor array.', type: 'standard' },
      { text: 'Classified intelligence update received from HQ.', type: 'encrypted' }
    ];
    
    const randomAgent = agents[Math.floor(Math.random() * agents.length)];
    const randomMessage = messages[Math.floor(Math.random() * messages.length)];
    
    const id = (this.feedItems.length + 1).toString();
    
    const feedItem: FeedItem = {
      id,
      agent: randomAgent.name,
      agentInitials: randomAgent.initials,
      timestamp: new Date().toISOString(),
      message: randomMessage.text,
      type: randomMessage.type as 'standard' | 'alert' | 'encrypted'
    };
    
    if (Math.random() > 0.7) {
      feedItem.progress = Math.floor(Math.random() * 100);
    }
    
    if (Math.random() > 0.8) {
      feedItem.actions = [
        { id: `action-${id}-1`, label: 'INVESTIGATE' },
        { id: `action-${id}-2`, label: 'DISMISS' }
      ];
    }
    
    if (randomMessage.type === 'encrypted') {
      feedItem.reference = `REF-${Math.floor(Math.random() * 1000)}-${Math.floor(Math.random() * 100)}`;
    }
    
    this.feedItems.push(feedItem);
    return feedItem;
  }
  
  async processCommand(command: string): Promise<FeedItem> {
    const id = (this.feedItems.length + 1).toString();
    
    // Process command logic here
    let response = "Command not recognized.";
    let type: 'standard' | 'alert' | 'encrypted' = 'standard';
    
    if (command.toLowerCase().includes('help')) {
      response = "Available commands: status, secure, scan, report";
    } else if (command.toLowerCase().includes('status')) {
      response = "All systems operational. Network integrity at 97.8%.";
    } else if (command.toLowerCase().includes('secure') || command.toLowerCase().includes('encrypt')) {
      response = "Communications encryption protocol engaged.";
      type = 'encrypted';
    } else if (command.toLowerCase().includes('scan')) {
      response = "Initiating security scan. Estimated time: 3 minutes.";
    } else if (command.toLowerCase().includes('report')) {
      response = "Generating incident report. Reference #IR-" + Math.floor(Math.random() * 10000);
    }
    
    const feedItem: FeedItem = {
      id,
      agent: 'System',
      agentInitials: 'SYS',
      timestamp: new Date().toISOString(),
      message: response,
      type
    };
    
    if (command.toLowerCase().includes('scan')) {
      feedItem.progress = 0;
    }
    
    this.feedItems.push(feedItem);
    return feedItem;
  }
  
  async processAction(actionId: string, feedItemId: string): Promise<FeedItem | null> {
    const feedItem = this.feedItems.find(item => item.id === feedItemId);
    
    if (!feedItem || !feedItem.actions) {
      return null;
    }
    
    const action = feedItem.actions.find(a => a.id === actionId);
    if (!action) {
      return null;
    }
    
    // Process the action
    const id = (this.feedItems.length + 1).toString();
    
    let response = "";
    if (action.label === 'INVESTIGATE') {
      response = `Investigation initiated for incident ${feedItemId}. Security team notified.`;
    } else if (action.label === 'DISMISS') {
      response = `Alert ${feedItemId} marked as resolved. No further action required.`;
    } else {
      response = `Action ${action.label} processed successfully.`;
    }
    
    const newFeedItem: FeedItem = {
      id,
      agent: 'System',
      agentInitials: 'SYS',
      timestamp: new Date().toISOString(),
      message: response,
      type: 'standard',
      reference: feedItemId
    };
    
    this.feedItems.push(newFeedItem);
    return newFeedItem;
  }
  
  async getTeamMembers(): Promise<TeamMember[]> {
    return this.teamMembers;
  }
  
  async getMissionObjectives(): Promise<MissionObjective[]> {
    return this.missionObjectives;
  }
  
  async createMissionObjective(objective: Partial<MissionObjective>): Promise<MissionObjective> {
    const id = (this.missionObjectives.length + 1).toString();
    
    const newObjective: MissionObjective = {
      id,
      title: objective.title || 'New Objective',
      description: objective.description || 'Define mission parameters...',
      type: objective.type || 'standard',
      progress: objective.progress !== undefined ? objective.progress : 0,
      level: objective.level || 1,
      deadline: objective.deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      isCompleted: objective.isCompleted || false
    };
    
    this.missionObjectives.push(newObjective);
    return newObjective;
  }
  
  async getSituationalMap(): Promise<{ nodes: MapNode[], connections: MapConnection[] }> {
    return {
      nodes: this.mapNodes,
      connections: this.mapConnections
    };
  }
  
  async getMessages(): Promise<Message[]> {
    return this.messages;
  }
  
  async createMessage(content: string, encrypted: boolean): Promise<Message> {
    const id = (this.messages.length + 1).toString();
    
    const newMessage: Message = {
      id,
      sender: 'You',
      content,
      timestamp: new Date().toISOString(),
      encrypted,
      isFromCurrentUser: true
    };
    
    this.messages.push(newMessage);
    return newMessage;
  }
}

export const storage = new MemStorage();
