import { 
  users, type User, type InsertUser,
  teamMembers, type TeamMember, type InsertTeamMember,
  operationLogs, type OperationLog, type InsertOperationLog,
  objectives, type Objective, type InsertObjective,
  developmentPlans, type DevelopmentPlan, type InsertDevelopmentPlan,
  fieldOperations, type FieldOperation, type InsertFieldOperation,
  messages, type Message, type InsertMessage,
  // ZK Engagement Protocol types
  zkIdentities, type ZkIdentity, type InsertZkIdentity,
  zkAgentGroups, type ZkAgentGroup, type InsertZkAgentGroup,
  zkGroupMemberships, type ZkGroupMembership, type InsertZkGroupMembership,
  zkEngagementRituals, type ZkEngagementRitual, type InsertZkEngagementRitual,
  zkProofSubmissions, type ZkProofSubmission, type InsertZkProofSubmission,
  zkBadges, type ZkBadge, type InsertZkBadge,
  zkBadgeAwards, type ZkBadgeAward, type InsertZkBadgeAward,
  // Encrypted communication
  encryptedMessages, type EncryptedMessage, type InsertEncryptedMessage,
  // Security monitoring
  securityThreats, type SecurityThreat, type InsertSecurityThreat,
  // Project Management
  portfolios, type Portfolio, 
  projects, type Project,
  wbsItems, type WbsItem,
  resourceAssignments,
  // Estimation & Sales
  estimations,
  laborEstimates,
  materialItems,
  erpEstimationSettings
} from "@shared/schema";
import { eq, and, desc, isNull, or } from 'drizzle-orm';
import { db, pool } from './db';

// Storage interface with all required CRUD operations
export interface IStorage {
  // User operations
  getAllUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByAccessCode(accessCode: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined>;
  
  // Team members operations
  getAllTeamMembers(): Promise<TeamMember[]>;
  getTeamMember(id: number): Promise<TeamMember | undefined>;
  getTeamMemberByUserId(userId: number): Promise<TeamMember | undefined>;
  getTeamMemberByCodeName(codeName: string): Promise<TeamMember | undefined>;
  createTeamMember(member: InsertTeamMember): Promise<TeamMember>;
  updateTeamMemberStatus(id: number, status: string): Promise<TeamMember | undefined>;
  updateTeamMember(id: number, updates: Partial<InsertTeamMember>): Promise<TeamMember | undefined>;
  deleteTeamMember(id: number): Promise<boolean>;
  
  // Development plans operations
  getDevelopmentPlans(teamMemberId?: number): Promise<DevelopmentPlan[]>;
  getDevelopmentPlan(id: number): Promise<DevelopmentPlan | undefined>;
  createDevelopmentPlan(plan: InsertDevelopmentPlan): Promise<DevelopmentPlan>;
  updateDevelopmentPlan(id: number, updates: Partial<InsertDevelopmentPlan>): Promise<DevelopmentPlan | undefined>;
  deleteDevelopmentPlan(id: number): Promise<boolean>;
  
  // Field operations
  getFieldOperations(teamMemberId?: number): Promise<FieldOperation[]>;
  getFieldOperation(id: number): Promise<FieldOperation | undefined>;
  createFieldOperation(operation: InsertFieldOperation): Promise<FieldOperation>;
  updateFieldOperation(id: number, updates: Partial<InsertFieldOperation>): Promise<FieldOperation | undefined>;
  deleteFieldOperation(id: number): Promise<boolean>;
  
  // Operation logs
  getOperationLogs(): Promise<OperationLog[]>;
  addOperationLog(log: { operatorId: number, message: string, isAlert: boolean }): Promise<OperationLog>;
  
  // Objectives
  getObjectives(): Promise<Objective[]>;
  getObjective(id: number): Promise<Objective | undefined>;
  createObjective(objective: InsertObjective): Promise<Objective>;
  updateObjectiveProgress(id: number, progress: number): Promise<Objective | undefined>;
  
  // Messages
  getMessages(): Promise<Message[]>;
  addMessage(message: { senderId: number, content: string, isClassified: boolean }): Promise<Message>;
  
  // ZK Identity operations
  getZkIdentities(userId?: number): Promise<ZkIdentity[]>;
  getZkIdentity(id: number): Promise<ZkIdentity | undefined>;
  getZkIdentityByCommitment(commitment: string): Promise<ZkIdentity | undefined>;
  createZkIdentity(identity: InsertZkIdentity): Promise<ZkIdentity>;
  updateZkIdentity(id: number, updates: Partial<InsertZkIdentity>): Promise<ZkIdentity | undefined>;
  
  // ZK Agent Group operations
  getZkAgentGroups(): Promise<ZkAgentGroup[]>;
  getZkAgentGroup(id: number): Promise<ZkAgentGroup | undefined>;
  createZkAgentGroup(group: InsertZkAgentGroup): Promise<ZkAgentGroup>;
  updateZkAgentGroup(id: number, updates: Partial<InsertZkAgentGroup>): Promise<ZkAgentGroup | undefined>;
  
  // ZK Group Membership operations
  getZkGroupMemberships(groupId?: number, identityId?: number): Promise<ZkGroupMembership[]>;
  getZkGroupMembership(id: number): Promise<ZkGroupMembership | undefined>;
  createZkGroupMembership(membership: InsertZkGroupMembership): Promise<ZkGroupMembership>;
  updateZkGroupMembership(id: number, active: boolean): Promise<ZkGroupMembership | undefined>;
  
  // ZK Engagement Ritual operations
  getZkEngagementRituals(groupId?: number): Promise<ZkEngagementRitual[]>;
  getZkEngagementRitual(id: number): Promise<ZkEngagementRitual | undefined>;
  createZkEngagementRitual(ritual: InsertZkEngagementRitual): Promise<ZkEngagementRitual>;
  updateZkEngagementRitual(id: number, updates: Partial<InsertZkEngagementRitual>): Promise<ZkEngagementRitual | undefined>;
  
  // ZK Proof Submission operations
  getZkProofSubmissions(ritualId?: number, groupId?: number): Promise<ZkProofSubmission[]>;
  getZkProofSubmission(id: number): Promise<ZkProofSubmission | undefined>;
  getZkProofSubmissionByNullifierHash(nullifierHash: string): Promise<ZkProofSubmission | undefined>;
  createZkProofSubmission(submission: InsertZkProofSubmission): Promise<ZkProofSubmission>;
  verifyZkProofSubmission(id: number, verified: boolean): Promise<ZkProofSubmission | undefined>;
  updateZkProofSubmission(id: number, updates: Partial<ZkProofSubmission>): Promise<ZkProofSubmission | undefined>;
  
  // Engagement Verification operations
  updateFieldOperationWithProof(id: number, proofId: number, verificationStatus: string, engagementHash?: string): Promise<FieldOperation | undefined>;
  updateDevelopmentPlanWithProof(id: number, proofId: number, verificationStatus: string, engagementHash?: string): Promise<DevelopmentPlan | undefined>;
  
  // ZK Badge operations
  getZkBadges(ritualId?: number): Promise<ZkBadge[]>;
  getZkBadge(id: number): Promise<ZkBadge | undefined>;
  createZkBadge(badge: InsertZkBadge): Promise<ZkBadge>;
  updateZkBadge(id: number, updates: Partial<InsertZkBadge>): Promise<ZkBadge | undefined>;
  
  // ZK Badge Award operations
  getZkBadgeAwards(userId?: number, badgeId?: number): Promise<ZkBadgeAward[]>;
  getZkBadgeAward(id: number): Promise<ZkBadgeAward | undefined>;
  createZkBadgeAward(award: InsertZkBadgeAward): Promise<ZkBadgeAward>;
  updateZkBadgeAward(id: number, updates: Partial<InsertZkBadgeAward>): Promise<ZkBadgeAward | undefined>;
  
  // Encrypted Messages operations
  getEncryptedMessages(groupId?: number, senderId?: number): Promise<EncryptedMessage[]>;
  getEncryptedMessage(id: number): Promise<EncryptedMessage | undefined>;
  createEncryptedMessage(message: InsertEncryptedMessage): Promise<EncryptedMessage>;
  
  // Security Threat operations
  getSecurityThreats(): Promise<SecurityThreat[]>;
  getSecurityThreat(id: number): Promise<SecurityThreat | undefined>;
  createSecurityThreat(threat: InsertSecurityThreat): Promise<SecurityThreat>;
  updateSecurityThreatBlockStatus(id: number, blockedStatus: string): Promise<SecurityThreat | undefined>;
  updateSecurityThreatByIp(ipAddress: string, blockedStatus: string): Promise<SecurityThreat[]>;
  
  // Project Management operations
  getProjects(): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  getPortfolios(): Promise<Portfolio[]>;
  getPortfolio(id: number): Promise<Portfolio | undefined>;
  getWbsItems(projectId?: number): Promise<WbsItem[]>;
  getResourceAssignments(): Promise<any[]>; // ResourceAssignment
  
  // Estimation & Sales operations
  getEstimations(): Promise<any[]>; // Estimation
  getEstimation(id: number): Promise<any | undefined>; // Estimation
  getLaborEstimates(estimationId?: number): Promise<any[]>; // LaborEstimate
  getMaterialItems(estimationId?: number): Promise<any[]>; // MaterialItem
  getErpEstimationSettings(): Promise<any | undefined>; // ErpEstimationSettings
  
  // Behavioral Analysis operations
  recordBehavioralEvent(event: any): Promise<any>; // BehavioralEvent
  getBehavioralEvents(userId?: number, startDate?: Date, endDate?: Date): Promise<any[]>; // BehavioralEvent
  getBehavioralEvent(id: number): Promise<any | undefined>; // BehavioralEvent
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private teamMembers: Map<number, TeamMember>;
  private opLogs: Map<number, OperationLog>;
  private objectivesList: Map<number, Objective>;
  private developmentPlansList: Map<number, DevelopmentPlan>;
  private fieldOperationsList: Map<number, FieldOperation>;
  private messagesList: Map<number, Message>;
  
  // ZK-related storage maps
  private zkIdentitiesList: Map<number, ZkIdentity>;
  private zkAgentGroupsList: Map<number, ZkAgentGroup>;
  private zkGroupMembershipsList: Map<number, ZkGroupMembership>;
  private zkEngagementRitualsList: Map<number, ZkEngagementRitual>;
  private zkProofSubmissionsList: Map<number, ZkProofSubmission>;
  private zkBadgesList: Map<number, ZkBadge>;
  private zkBadgeAwardsList: Map<number, ZkBadgeAward>;
  private encryptedMessagesList: Map<number, EncryptedMessage>;
  private securityThreatsList: Map<number, SecurityThreat>;
  private behavioralEventsList: Map<number, any>;
  
  private userId: number;
  private teamMemberId: number;
  private opLogId: number;
  private objectiveId: number;
  private devPlanId: number;
  private fieldOpId: number;
  private messageId: number;
  
  // ZK-related IDs
  private zkIdentityId: number;
  private zkAgentGroupId: number;
  private zkGroupMembershipId: number;
  private zkEngagementRitualId: number;
  private zkProofSubmissionId: number;
  private zkBadgeId: number;
  private zkBadgeAwardId: number;
  private encryptedMessageId: number;
  private securityThreatId: number;
  private behavioralEventId: number;

  constructor() {
    this.users = new Map();
    this.teamMembers = new Map();
    this.opLogs = new Map();
    this.objectivesList = new Map();
    this.developmentPlansList = new Map();
    this.fieldOperationsList = new Map();
    this.messagesList = new Map();
    
    // Initialize ZK-related storage maps
    this.zkIdentitiesList = new Map();
    this.zkAgentGroupsList = new Map();
    this.zkGroupMembershipsList = new Map();
    this.zkEngagementRitualsList = new Map();
    this.zkProofSubmissionsList = new Map();
    this.zkBadgesList = new Map();
    this.zkBadgeAwardsList = new Map();
    this.encryptedMessagesList = new Map();
    this.securityThreatsList = new Map();
    this.behavioralEventsList = new Map();
    
    this.userId = 1;
    this.teamMemberId = 1;
    this.opLogId = 1;
    this.objectiveId = 1;
    this.devPlanId = 1;
    this.fieldOpId = 1;
    this.messageId = 1;
    
    // Initialize ZK-related IDs
    this.zkIdentityId = 1;
    this.zkAgentGroupId = 1;
    this.zkGroupMembershipId = 1;
    this.zkEngagementRitualId = 1;
    this.zkProofSubmissionId = 1;
    this.zkBadgeId = 1;
    this.zkBadgeAwardId = 1;
    this.encryptedMessageId = 1;
    this.securityThreatId = 1;
    this.behavioralEventId = 1;
    
    // Add some initial data
    this.initializeData();
  }
  
  private initializeData() {
    // Create primary user with code name Flaukowski
    const primaryUser = this.createUserInternal({
      username: "flaukowski",
      password: "flaukowski123",
      accessCode: "4323",
      role: "Administrator"
    });
    
    // Keep these users commented out for reference but not active
    /* 
    const admin = this.createUserInternal({
      password: "admin123",
      accessCode: "admin",
      role: "Administrator"
    });
    
    const analyst = this.createUserInternal({
      password: "analyst123",
      accessCode: "5678",
      role: "Analyst"
    });
    
    const operator = this.createUserInternal({
      password: "operator123",
      accessCode: "9012",
      role: "Operator"
    });
    */
    
    // Create team member for Flaukowski
    const flaukowskiMember = this.createTeamMemberInternal({
      userId: primaryUser.id,
      role: "Administrator",
      status: "active",
      initials: "FL",
      color: "phosphor",
      codeName: "FLAUKOWSKI",
      clearanceLevel: "LEVEL_5",
      specialization: "Cryptography",
      fieldExperience: 15,
      activeDeployment: false,
      isProjectManager: true,
      isEngineer: true
    });
    
    /* Commented out for reference
    const adminMember = this.createTeamMemberInternal({
      userId: admin.id,
      role: "Administrator",
      status: "active",
      initials: "AD",
      color: "phosphor",
      codeName: "ORACLE",
      clearanceLevel: "LEVEL_5",
      specialization: "Cryptography",
      fieldExperience: 12,
      activeDeployment: false,
      isProjectManager: true,
      isEngineer: false
    });*/
    
    /* Commented out for reference
    const analystMember = this.createTeamMemberInternal({
      userId: analyst.id,
      role: "Analyst",
      status: "focused",
      initials: "AN",
      color: "amber",
      codeName: "FALCON",
      clearanceLevel: "LEVEL_4",
      specialization: "Data Analytics",
      fieldExperience: 8,
      activeDeployment: false,
      isProjectManager: false,
      isEngineer: true
    });
    
    const operatorMember = this.createTeamMemberInternal({
      userId: operator.id,
      role: "Operator",
      status: "active",
      initials: "OP",
      color: "static-dark",
      codeName: "SHADOW",
      clearanceLevel: "LEVEL_3",
      specialization: "Field Ops",
      fieldExperience: 15,
      activeDeployment: true,
      isProjectManager: false,
      isEngineer: true
    });
    */
    
    // Create objectives for Flaukowski
    this.createObjectiveInternal({
      description: "Implement advanced zero-knowledge security protocols",
      progress: 65,
      priority: "HIGH",
      assignedToId: primaryUser.id
    });
    
    this.createObjectiveInternal({
      description: "Enhance honeypot security system",
      progress: 80,
      priority: "HIGH",
      assignedToId: primaryUser.id
    });
    
    this.createObjectiveInternal({
      description: "Evaluate security of client-side authentication",
      progress: 40,
      priority: "MEDIUM",
      assignedToId: primaryUser.id
    });
    
    // Add development plan for Flaukowski
    this.createDevelopmentPlanInternal({
      teamMemberId: flaukowskiMember.id,
      title: "Advanced Zero-Knowledge Proof Systems",
      description: "Training in next-generation ZK protocols and implementations",
      skillCategory: "SECURITY",
      priority: "HIGH",
      status: "IN_PROGRESS",
      completionPercentage: 70,
      startDate: new Date(),
      targetDate: new Date(new Date().setMonth(new Date().getMonth() + 2))
    });
    
    /* Commented out for reference
    this.createDevelopmentPlanInternal({
      teamMemberId: analystMember.id,
      title: "Neural Network Pattern Recognition",
      description: "Advanced training in detecting anomalies using AI methods",
      skillCategory: "TECHNICAL",
      priority: "MEDIUM",
      status: "PENDING",
      completionPercentage: 15,
      startDate: new Date(),
      targetDate: new Date(new Date().setMonth(new Date().getMonth() + 6))
    });
    
    this.createDevelopmentPlanInternal({
      teamMemberId: operatorMember.id,
      title: "Field Communication Protocols",
      description: "Training on new secure field communication methods",
      skillCategory: "FIELD_OPS",
      priority: "HIGH",
      status: "COMPLETED",
      completionPercentage: 100,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 2)),
      targetDate: new Date(new Date().setDate(new Date().getDate() - 5))
    });
    */
    
    // Add field operations for Flaukowski
    this.createFieldOperationInternal({
      teamMemberId: flaukowskiMember.id,
      codeName: "SILENT_GUARDIAN",
      description: "Deploy honeypot system to production environment",
      location: "CENTRAL-HQ",
      status: "ACTIVE",
      securityLevel: "LEVEL_5",
      startDate: new Date(),
      endDate: new Date(new Date().setDate(new Date().getDate() + 3)),
      notes: "Honeypot system fully operational with 7 trap endpoints"
    });
    
    this.createFieldOperationInternal({
      teamMemberId: flaukowskiMember.id,
      codeName: "WATCHMAN",
      description: "Implement ZK proof verification for team communications",
      location: "SECTOR-3",
      status: "PENDING",
      securityLevel: "LEVEL_4",
      startDate: new Date(new Date().setDate(new Date().getDate() + 7)),
      notes: "Will require cooperation from all team members for key generation"
    });
    
    // Add operation logs
    this.addOperationLogInternal({
      operatorId: primaryUser.id,
      message: "Honeypot security system initialized with 7 traps",
      isAlert: false
    });
    
    this.addOperationLogInternal({
      operatorId: primaryUser.id,
      message: "Security threat detected: Potential credential harvesting attempt",
      isAlert: true
    });
    
    // Add messages
    this.addMessageInternal({
      senderId: primaryUser.id,
      content: "All systems operational. Security monitoring active.",
      isClassified: false
    });
    
    this.addMessageInternal({
      senderId: primaryUser.id,
      content: "Classified: New honeypot detection patterns implemented. Monitor for false positives.",
      isClassified: true
    });
  }
  
  private createUserInternal(insertUser: InsertUser): User {
    const id = this.userId++;
    // Ensure role is not undefined (convert to null if it's undefined)
    const role = insertUser.role === undefined ? null : insertUser.role;
    // Set username to null by default if not provided
    const username = insertUser.username || null;
    
    const user: User = { 
      id,
      username,
      password: insertUser.password,
      accessCode: insertUser.accessCode,
      role
    };
    this.users.set(id, user);
    return user;
  }
  
  private createTeamMemberInternal(insertMember: InsertTeamMember): TeamMember {
    const id = this.teamMemberId++;
    // Extract fields we need
    const { userId, role, initials, color } = insertMember;
    // Ensure status has a default value if not provided - use nullish coalescing
    const status = insertMember.status ?? "offline";
    const codeName = insertMember.codeName ?? null;
    const clearanceLevel = insertMember.clearanceLevel ?? "LEVEL_1";
    const specialization = insertMember.specialization ?? null;
    const fieldExperience = insertMember.fieldExperience ?? 0;
    const activeDeployment = insertMember.activeDeployment ?? false;
    const isProjectManager = insertMember.isProjectManager ?? false;
    const isEngineer = insertMember.isEngineer ?? false;
    
    // Create TeamMember object with all required fields
    const teamMember: TeamMember = { 
      id,
      userId,
      role,
      status,
      initials,
      color,
      codeName,
      clearanceLevel,
      specialization,
      fieldExperience,
      activeDeployment,
      isProjectManager,
      isEngineer
    };
    this.teamMembers.set(id, teamMember);
    return teamMember;
  }
  
  private createObjectiveInternal(insertObjective: InsertObjective): Objective {
    const id = this.objectiveId++;
    // Extract fields we need
    const { description, priority } = insertObjective;
    
    // Ensure progress has a default value if not provided - use nullish coalescing
    const progress = insertObjective.progress ?? 0;
    
    // Ensure assignedToId is null if not provided
    const assignedToId = insertObjective.assignedToId ?? null;
    
    // Create Objective object with all required fields
    const objective: Objective = { 
      id,
      description,
      progress,
      priority,
      assignedToId
    };
    this.objectivesList.set(id, objective);
    return objective;
  }
  
  private addOperationLogInternal(log: { operatorId: number, message: string, isAlert: boolean }): OperationLog {
    const id = this.opLogId++;
    const timestamp = new Date();
    const opLog: OperationLog = { 
      id, 
      operatorId: log.operatorId, 
      message: log.message, 
      isAlert: log.isAlert,
      timestamp 
    };
    this.opLogs.set(id, opLog);
    return opLog;
  }
  
  private addMessageInternal(message: { senderId: number, content: string, isClassified: boolean }): Message {
    const id = this.messageId++;
    const timestamp = new Date();
    const newMessage: Message = { 
      id, 
      senderId: message.senderId, 
      content: message.content, 
      isClassified: message.isClassified,
      timestamp 
    };
    this.messagesList.set(id, newMessage);
    return newMessage;
  }

  // User operations
  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }
  
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  // This method is deprecated but required by interface
  async getUserByUsername(username: string): Promise<User | undefined> {
    console.log(`Looking for user with codename instead of username: '${username}'`);
    // Instead of using username, we'll look up by codename
    const teamMember = await this.getTeamMemberByCodeName(username);
    if (teamMember) {
      const user = this.users.get(teamMember.userId);
      if (user) {
        console.log(`Found user through team member codename: ${user.id}`);
        return user;
      }
    }
    
    console.log('No matching user found by codename');
    return undefined;
  }
  
  async getUserByAccessCode(accessCode: string): Promise<User | undefined> {
    console.log(`Looking for user with access code: ${accessCode}`);
    const users = Array.from(this.users.values());
    console.log(`Found ${users.length} total users in system`);
    
    // Explicitly log each user's access code for comparison (sensitive but needed for debugging)
    users.forEach(user => {
      console.log(`  User ${user.id}: Access code '${user.accessCode}' (exact match: ${user.accessCode === accessCode})`);
    });
    
    // Use exact string comparison
    const foundUser = users.find(user => user.accessCode === accessCode);
    console.log(foundUser ? `Found matching user with ID: ${foundUser.id}` : 'No matching user found');
    
    return foundUser;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    return this.createUserInternal(insertUser);
  }
  
  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }
  
  // Team member operations
  async getAllTeamMembers(): Promise<TeamMember[]> {
    return Array.from(this.teamMembers.values());
  }
  
  async getTeamMember(id: number): Promise<TeamMember | undefined> {
    return this.teamMembers.get(id);
  }
  
  async createTeamMember(member: InsertTeamMember): Promise<TeamMember> {
    return this.createTeamMemberInternal(member);
  }
  
  async getTeamMemberByUserId(userId: number): Promise<TeamMember | undefined> {
    return Array.from(this.teamMembers.values()).find(
      (member) => member.userId === userId
    );
  }
  
  async getTeamMemberByCodeName(codeName: string): Promise<TeamMember | undefined> {
    console.log(`Looking for team member with codeName: '${codeName}'`);
    const teamMembers = Array.from(this.teamMembers.values());
    console.log(`Found ${teamMembers.length} total team members in system`);
    
    // Log all team members for debugging
    teamMembers.forEach(tm => {
      console.log(`  Team Member ID: ${tm.id}, Code Name: '${tm.codeName}'`);
    });
    
    // Case-insensitive matching
    const match = teamMembers.find(
      (member) => member.codeName && member.codeName.toLowerCase() === codeName.toLowerCase()
    );
    
    if (match) {
      console.log(`Found team member by codeName: ${match.id} with userId: ${match.userId}`);
    } else {
      console.log('No matching team member found by codeName');
    }
    
    return match;
  }

  async updateTeamMemberStatus(id: number, status: string): Promise<TeamMember | undefined> {
    const member = this.teamMembers.get(id);
    if (!member) return undefined;
    
    const updatedMember = { ...member, status };
    this.teamMembers.set(id, updatedMember);
    return updatedMember;
  }
  
  async updateTeamMember(id: number, updates: Partial<InsertTeamMember>): Promise<TeamMember | undefined> {
    const member = this.teamMembers.get(id);
    if (!member) return undefined;
    
    const updatedMember = { ...member, ...updates };
    this.teamMembers.set(id, updatedMember);
    return updatedMember;
  }
  
  async deleteTeamMember(id: number): Promise<boolean> {
    return this.teamMembers.delete(id);
  }
  
  // Operation logs
  async getOperationLogs(): Promise<OperationLog[]> {
    return Array.from(this.opLogs.values())
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }
  
  async addOperationLog(log: { operatorId: number, message: string, isAlert: boolean }): Promise<OperationLog> {
    return this.addOperationLogInternal(log);
  }
  
  // Objectives
  async getObjectives(): Promise<Objective[]> {
    return Array.from(this.objectivesList.values());
  }
  
  async getObjective(id: number): Promise<Objective | undefined> {
    return this.objectivesList.get(id);
  }
  
  async createObjective(objective: InsertObjective): Promise<Objective> {
    return this.createObjectiveInternal(objective);
  }
  
  async updateObjectiveProgress(id: number, progress: number): Promise<Objective | undefined> {
    const objective = this.objectivesList.get(id);
    if (!objective) return undefined;
    
    const updatedObjective = { ...objective, progress };
    this.objectivesList.set(id, updatedObjective);
    return updatedObjective;
  }
  
  // Messages
  async getMessages(): Promise<Message[]> {
    return Array.from(this.messagesList.values())
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }
  
  async addMessage(message: { senderId: number, content: string, isClassified: boolean }): Promise<Message> {
    return this.addMessageInternal(message);
  }
  
  // Development Plans operations
  private createDevelopmentPlanInternal(insertPlan: InsertDevelopmentPlan): DevelopmentPlan {
    const id = this.devPlanId++;
    const startDate = insertPlan.startDate ?? new Date();
    const targetDate = insertPlan.targetDate ?? null;
    const status = insertPlan.status ?? "PENDING";
    const priority = insertPlan.priority ?? "MEDIUM";
    const feedback = insertPlan.feedback ?? null;
    const completionPercentage = insertPlan.completionPercentage ?? 0;
    const proofId = insertPlan.proofId ?? null;
    const engagementHash = insertPlan.engagementHash ?? null;
    const verificationStatus = insertPlan.verificationStatus ?? null;
    
    const plan: DevelopmentPlan = {
      id,
      teamMemberId: insertPlan.teamMemberId,
      title: insertPlan.title,
      description: insertPlan.description,
      startDate,
      targetDate,
      status,
      skillCategory: insertPlan.skillCategory,
      priority,
      feedback,
      completionPercentage,
      proofId,
      engagementHash,
      verificationStatus
    };
    
    this.developmentPlansList.set(id, plan);
    return plan;
  }
  
  async getDevelopmentPlans(teamMemberId?: number): Promise<DevelopmentPlan[]> {
    const plans = Array.from(this.developmentPlansList.values());
    if (teamMemberId) {
      return plans.filter(plan => plan.teamMemberId === teamMemberId);
    }
    return plans;
  }
  
  async getDevelopmentPlan(id: number): Promise<DevelopmentPlan | undefined> {
    return this.developmentPlansList.get(id);
  }
  
  async createDevelopmentPlan(plan: InsertDevelopmentPlan): Promise<DevelopmentPlan> {
    return this.createDevelopmentPlanInternal(plan);
  }
  
  async updateDevelopmentPlan(id: number, updates: Partial<InsertDevelopmentPlan>): Promise<DevelopmentPlan | undefined> {
    const plan = this.developmentPlansList.get(id);
    if (!plan) return undefined;
    
    const updatedPlan = { ...plan, ...updates };
    this.developmentPlansList.set(id, updatedPlan);
    return updatedPlan;
  }
  
  async deleteDevelopmentPlan(id: number): Promise<boolean> {
    return this.developmentPlansList.delete(id);
  }
  
  // Field Operations
  private createFieldOperationInternal(insertOp: InsertFieldOperation): FieldOperation {
    const id = this.fieldOpId++;
    const startDate = insertOp.startDate ?? new Date();
    const endDate = insertOp.endDate ?? null;
    const status = insertOp.status ?? "ACTIVE";
    const securityLevel = insertOp.securityLevel ?? "LEVEL_3";
    const location = insertOp.location ?? null;
    const notes = insertOp.notes ?? null;
    const proofId = insertOp.proofId ?? null;
    const engagementHash = insertOp.engagementHash ?? null;
    const verificationStatus = insertOp.verificationStatus ?? null;
    
    const operation: FieldOperation = {
      id,
      codeName: insertOp.codeName,
      teamMemberId: insertOp.teamMemberId,
      description: insertOp.description,
      location,
      startDate,
      endDate,
      status,
      securityLevel,
      notes,
      proofId,
      engagementHash,
      verificationStatus
    };
    
    this.fieldOperationsList.set(id, operation);
    return operation;
  }
  
  async getFieldOperations(teamMemberId?: number): Promise<FieldOperation[]> {
    const operations = Array.from(this.fieldOperationsList.values());
    if (teamMemberId) {
      return operations.filter(op => op.teamMemberId === teamMemberId);
    }
    return operations;
  }
  
  async getFieldOperation(id: number): Promise<FieldOperation | undefined> {
    return this.fieldOperationsList.get(id);
  }
  
  async createFieldOperation(operation: InsertFieldOperation): Promise<FieldOperation> {
    return this.createFieldOperationInternal(operation);
  }
  
  async updateFieldOperation(id: number, updates: Partial<InsertFieldOperation>): Promise<FieldOperation | undefined> {
    const operation = this.fieldOperationsList.get(id);
    if (!operation) return undefined;
    
    const updatedOperation = { ...operation, ...updates };
    this.fieldOperationsList.set(id, updatedOperation);
    return updatedOperation;
  }
  
  async deleteFieldOperation(id: number): Promise<boolean> {
    return this.fieldOperationsList.delete(id);
  }

  // ZK Identity operations
  private createZkIdentityInternal(insertIdentity: InsertZkIdentity): ZkIdentity {
    const id = this.zkIdentityId++;
    const createdAt = insertIdentity.createdAt || new Date();
    const updatedAt = new Date();
    
    const identity: ZkIdentity = {
      id,
      userId: insertIdentity.userId,
      identityCommitment: insertIdentity.identityCommitment,
      enabled: insertIdentity.enabled ?? true,
      identityTrapdoor: insertIdentity.identityTrapdoor || null,
      identityNullifier: insertIdentity.identityNullifier || null,
      createdAt,
      updatedAt
    };
    
    this.zkIdentitiesList.set(id, identity);
    return identity;
  }
  
  async getZkIdentities(userId?: number): Promise<ZkIdentity[]> {
    const identities = Array.from(this.zkIdentitiesList.values());
    if (userId) {
      return identities.filter(identity => identity.userId === userId);
    }
    return identities;
  }
  
  async getZkIdentity(id: number): Promise<ZkIdentity | undefined> {
    return this.zkIdentitiesList.get(id);
  }
  
  async getZkIdentityByCommitment(commitment: string): Promise<ZkIdentity | undefined> {
    return Array.from(this.zkIdentitiesList.values()).find(
      identity => identity.identityCommitment === commitment
    );
  }
  
  async createZkIdentity(identity: InsertZkIdentity): Promise<ZkIdentity> {
    return this.createZkIdentityInternal(identity);
  }
  
  async updateZkIdentity(id: number, updates: Partial<InsertZkIdentity>): Promise<ZkIdentity | undefined> {
    const identity = this.zkIdentitiesList.get(id);
    if (!identity) return undefined;
    
    const updatedIdentity = { 
      ...identity, 
      ...updates,
      updatedAt: new Date()
    };
    
    this.zkIdentitiesList.set(id, updatedIdentity);
    return updatedIdentity;
  }

  // ZK Agent Group operations
  private createZkAgentGroupInternal(insertGroup: InsertZkAgentGroup): ZkAgentGroup {
    const id = this.zkAgentGroupId++;
    const createdAt = new Date();
    const updatedAt = new Date();
    const memberCount = 0;
    
    const group: ZkAgentGroup = {
      id,
      name: insertGroup.name,
      description: insertGroup.description,
      root: insertGroup.root,
      depth: insertGroup.depth ?? 20,
      adminId: insertGroup.adminId,
      groupType: insertGroup.groupType ?? "OPERATIONAL",
      memberCount,
      createdAt,
      updatedAt
    };
    
    this.zkAgentGroupsList.set(id, group);
    return group;
  }
  
  async getZkAgentGroups(): Promise<ZkAgentGroup[]> {
    return Array.from(this.zkAgentGroupsList.values());
  }
  
  async getZkAgentGroup(id: number): Promise<ZkAgentGroup | undefined> {
    return this.zkAgentGroupsList.get(id);
  }
  
  async createZkAgentGroup(group: InsertZkAgentGroup): Promise<ZkAgentGroup> {
    return this.createZkAgentGroupInternal(group);
  }
  
  async updateZkAgentGroup(id: number, updates: Partial<InsertZkAgentGroup>): Promise<ZkAgentGroup | undefined> {
    const group = this.zkAgentGroupsList.get(id);
    if (!group) return undefined;
    
    const updatedGroup = { 
      ...group, 
      ...updates,
      updatedAt: new Date()
    };
    
    this.zkAgentGroupsList.set(id, updatedGroup);
    return updatedGroup;
  }

  // ZK Group Membership operations
  private createZkGroupMembershipInternal(insertMembership: InsertZkGroupMembership): ZkGroupMembership {
    const id = this.zkGroupMembershipId++;
    const createdAt = new Date();
    
    const membership: ZkGroupMembership = {
      id,
      groupId: insertMembership.groupId,
      identityId: insertMembership.identityId,
      active: insertMembership.active ?? true,
      index: insertMembership.index,
      createdAt
    };
    
    this.zkGroupMembershipsList.set(id, membership);
    
    // Update group member count
    const group = this.zkAgentGroupsList.get(insertMembership.groupId);
    if (group) {
      const updatedGroup = { 
        ...group, 
        memberCount: group.memberCount + 1,
        updatedAt: new Date()
      };
      this.zkAgentGroupsList.set(group.id, updatedGroup);
    }
    
    return membership;
  }
  
  async getZkGroupMemberships(groupId?: number, identityId?: number): Promise<ZkGroupMembership[]> {
    let memberships = Array.from(this.zkGroupMembershipsList.values());
    
    if (groupId) {
      memberships = memberships.filter(membership => membership.groupId === groupId);
    }
    
    if (identityId) {
      memberships = memberships.filter(membership => membership.identityId === identityId);
    }
    
    return memberships;
  }
  
  async getZkGroupMembership(id: number): Promise<ZkGroupMembership | undefined> {
    return this.zkGroupMembershipsList.get(id);
  }
  
  async createZkGroupMembership(membership: InsertZkGroupMembership): Promise<ZkGroupMembership> {
    return this.createZkGroupMembershipInternal(membership);
  }
  
  async updateZkGroupMembership(id: number, active: boolean): Promise<ZkGroupMembership | undefined> {
    const membership = this.zkGroupMembershipsList.get(id);
    if (!membership) return undefined;
    
    const updatedMembership = { ...membership, active };
    this.zkGroupMembershipsList.set(id, updatedMembership);
    
    // Update group member count if deactivating
    if (!active && membership.active) {
      const group = this.zkAgentGroupsList.get(membership.groupId);
      if (group && group.memberCount > 0) {
        const updatedGroup = { 
          ...group, 
          memberCount: group.memberCount - 1,
          updatedAt: new Date()
        };
        this.zkAgentGroupsList.set(group.id, updatedGroup);
      }
    }
    
    return updatedMembership;
  }
  
  // ZK Engagement Ritual operations
  private createZkEngagementRitualInternal(insertRitual: InsertZkEngagementRitual): ZkEngagementRitual {
    const id = this.zkEngagementRitualId++;
    const createdAt = new Date();
    const updatedAt = new Date();
    
    const ritual: ZkEngagementRitual = {
      id,
      name: insertRitual.name,
      description: insertRitual.description,
      verificationCircuit: insertRitual.verificationCircuit,
      groupId: insertRitual.groupId,
      frequency: insertRitual.frequency ?? "DAILY",
      challenge: insertRitual.challenge ?? null,
      requireLocation: insertRitual.requireLocation ?? false,
      requireTime: insertRitual.requireTime ?? true,
      privacyLevel: insertRitual.privacyLevel ?? "HIGH",
      createdAt,
      updatedAt
    };
    
    this.zkEngagementRitualsList.set(id, ritual);
    return ritual;
  }
  
  async getZkEngagementRituals(groupId?: number): Promise<ZkEngagementRitual[]> {
    const rituals = Array.from(this.zkEngagementRitualsList.values());
    if (groupId) {
      return rituals.filter(ritual => ritual.groupId === groupId);
    }
    return rituals;
  }
  
  async getZkEngagementRitual(id: number): Promise<ZkEngagementRitual | undefined> {
    return this.zkEngagementRitualsList.get(id);
  }
  
  async createZkEngagementRitual(ritual: InsertZkEngagementRitual): Promise<ZkEngagementRitual> {
    return this.createZkEngagementRitualInternal(ritual);
  }
  
  async updateZkEngagementRitual(id: number, updates: Partial<InsertZkEngagementRitual>): Promise<ZkEngagementRitual | undefined> {
    const ritual = this.zkEngagementRitualsList.get(id);
    if (!ritual) return undefined;
    
    const updatedRitual = { 
      ...ritual, 
      ...updates,
      updatedAt: new Date()
    };
    
    this.zkEngagementRitualsList.set(id, updatedRitual);
    return updatedRitual;
  }
  
  // ZK Proof Submission operations
  private createZkProofSubmissionInternal(insertSubmission: InsertZkProofSubmission): ZkProofSubmission {
    const id = this.zkProofSubmissionId++;
    const timestamp = new Date();
    const verified = false;
    const verifiedAt = null;
    
    const submission: ZkProofSubmission = {
      id,
      ritualId: insertSubmission.ritualId,
      groupId: insertSubmission.groupId,
      proof: insertSubmission.proof,
      publicSignals: insertSubmission.publicSignals,
      nullifierHash: insertSubmission.nullifierHash,
      timestamp,
      verified,
      verifiedAt,
      verifierChallengeHash: insertSubmission.verifierChallengeHash ?? null,
      metadata: insertSubmission.metadata ?? null
    };
    
    this.zkProofSubmissionsList.set(id, submission);
    return submission;
  }
  
  async getZkProofSubmissions(ritualId?: number, groupId?: number): Promise<ZkProofSubmission[]> {
    let submissions = Array.from(this.zkProofSubmissionsList.values())
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    
    if (ritualId) {
      submissions = submissions.filter(submission => submission.ritualId === ritualId);
    }
    
    if (groupId) {
      submissions = submissions.filter(submission => submission.groupId === groupId);
    }
    
    return submissions;
  }
  
  async getZkProofSubmission(id: number): Promise<ZkProofSubmission | undefined> {
    return this.zkProofSubmissionsList.get(id);
  }
  
  async getZkProofSubmissionByNullifierHash(nullifierHash: string): Promise<ZkProofSubmission | undefined> {
    return Array.from(this.zkProofSubmissionsList.values()).find(
      submission => submission.nullifierHash === nullifierHash
    );
  }
  
  async createZkProofSubmission(submission: InsertZkProofSubmission): Promise<ZkProofSubmission> {
    return this.createZkProofSubmissionInternal(submission);
  }
  
  async verifyZkProofSubmission(id: number, verified: boolean): Promise<ZkProofSubmission | undefined> {
    const submission = this.zkProofSubmissionsList.get(id);
    if (!submission) return undefined;
    
    const verifiedAt = verified ? new Date() : null;
    
    const updatedSubmission = { 
      ...submission, 
      verified, 
      verifiedAt 
    };
    
    this.zkProofSubmissionsList.set(id, updatedSubmission);
    return updatedSubmission;
  }
  
  // Functions for engagement verification linking
  async updateFieldOperationWithProof(id: number, proofId: number, verificationStatus: string, engagementHash?: string): Promise<FieldOperation | undefined> {
    const operation = this.fieldOperationsList.get(id);
    if (!operation) return undefined;
    
    // Use provided engagement hash or generate one
    const hashToUse = engagementHash || `eng-${Date.now()}-${id}-${proofId}`;
    
    const updatedOperation = { 
      ...operation, 
      proofId,
      verificationStatus,
      engagementHash: hashToUse
    };
    
    this.fieldOperationsList.set(id, updatedOperation);
    return updatedOperation;
  }
  
  async updateDevelopmentPlanWithProof(id: number, proofId: number, verificationStatus: string, engagementHash?: string): Promise<DevelopmentPlan | undefined> {
    const plan = this.developmentPlansList.get(id);
    if (!plan) return undefined;
    
    // Use provided engagement hash or generate one
    const hashToUse = engagementHash || `eng-${Date.now()}-${id}-${proofId}`;
    
    const updatedPlan = { 
      ...plan, 
      proofId,
      verificationStatus,
      engagementHash: hashToUse
    };
    
    this.developmentPlansList.set(id, updatedPlan);
    return updatedPlan;
  }
  
  async updateZkProofSubmission(id: number, updates: Partial<ZkProofSubmission>): Promise<ZkProofSubmission | undefined> {
    const submission = this.zkProofSubmissionsList.get(id);
    if (!submission) return undefined;
    
    const updatedSubmission = { ...submission, ...updates };
    this.zkProofSubmissionsList.set(id, updatedSubmission);
    return updatedSubmission;
  }
  
  // ZK Badge operations
  private createZkBadgeInternal(insertBadge: InsertZkBadge): ZkBadge {
    const id = this.zkBadgeId++;
    const createdAt = new Date();
    
    const badge: ZkBadge = {
      id,
      name: insertBadge.name,
      description: insertBadge.description,
      imageUrl: insertBadge.imageUrl,
      ritualId: insertBadge.ritualId ?? null,
      requiredProofs: insertBadge.requiredProofs ?? 1,
      rarity: insertBadge.rarity ?? "COMMON",
      metadata: insertBadge.metadata ?? null,
      createdAt
    };
    
    this.zkBadgesList.set(id, badge);
    return badge;
  }
  
  async getZkBadges(ritualId?: number): Promise<ZkBadge[]> {
    const badges = Array.from(this.zkBadgesList.values());
    if (ritualId) {
      return badges.filter(badge => badge.ritualId === ritualId);
    }
    return badges;
  }
  
  async getZkBadge(id: number): Promise<ZkBadge | undefined> {
    return this.zkBadgesList.get(id);
  }
  
  async createZkBadge(badge: InsertZkBadge): Promise<ZkBadge> {
    return this.createZkBadgeInternal(badge);
  }
  
  async updateZkBadge(id: number, updates: Partial<InsertZkBadge>): Promise<ZkBadge | undefined> {
    const badge = this.zkBadgesList.get(id);
    if (!badge) return undefined;
    
    const updatedBadge = { ...badge, ...updates };
    this.zkBadgesList.set(id, updatedBadge);
    return updatedBadge;
  }
  
  // ZK Badge Award operations
  private createZkBadgeAwardInternal(insertAward: InsertZkBadgeAward): ZkBadgeAward {
    const id = this.zkBadgeAwardId++;
    const awardedAt = new Date();
    
    const award: ZkBadgeAward = {
      id,
      badgeId: insertAward.badgeId,
      userId: insertAward.userId,
      proofCount: insertAward.proofCount ?? 1,
      publiclyVisible: insertAward.publiclyVisible ?? true,
      awardedAt
    };
    
    this.zkBadgeAwardsList.set(id, award);
    return award;
  }
  
  async getZkBadgeAwards(userId?: number, badgeId?: number): Promise<ZkBadgeAward[]> {
    let awards = Array.from(this.zkBadgeAwardsList.values())
      .sort((a, b) => b.awardedAt.getTime() - a.awardedAt.getTime());
    
    if (userId) {
      awards = awards.filter(award => award.userId === userId);
    }
    
    if (badgeId) {
      awards = awards.filter(award => award.badgeId === badgeId);
    }
    
    return awards;
  }
  
  async getZkBadgeAward(id: number): Promise<ZkBadgeAward | undefined> {
    return this.zkBadgeAwardsList.get(id);
  }
  
  async createZkBadgeAward(award: InsertZkBadgeAward): Promise<ZkBadgeAward> {
    return this.createZkBadgeAwardInternal(award);
  }
  
  async updateZkBadgeAward(id: number, updates: Partial<InsertZkBadgeAward>): Promise<ZkBadgeAward | undefined> {
    const award = this.zkBadgeAwardsList.get(id);
    if (!award) return undefined;
    
    const updatedAward = { ...award, ...updates };
    this.zkBadgeAwardsList.set(id, updatedAward);
    return updatedAward;
  }

  // Encrypted Messages operations
  private createEncryptedMessageInternal(insertMessage: InsertEncryptedMessage): EncryptedMessage {
    const id = this.encryptedMessageId++;
    const createdAt = new Date();
    
    const message: EncryptedMessage = {
      id,
      groupId: insertMessage.groupId,
      senderId: insertMessage.senderId,
      encryptedContent: insertMessage.encryptedContent,
      iv: insertMessage.iv,
      ephemPublicKey: insertMessage.ephemPublicKey,
      mac: insertMessage.mac,
      messageType: insertMessage.messageType || "OPERATIONAL",
      threadId: insertMessage.threadId || null,
      priority: insertMessage.priority || "MEDIUM",
      createdAt
    };
    
    this.encryptedMessagesList.set(id, message);
    return message;
  }
  
  async getEncryptedMessages(groupId?: number, senderId?: number): Promise<EncryptedMessage[]> {
    const messages = Array.from(this.encryptedMessagesList.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    if (groupId && senderId) {
      return messages.filter(msg => msg.groupId === groupId && msg.senderId === senderId);
    } else if (groupId) {
      return messages.filter(msg => msg.groupId === groupId);
    } else if (senderId) {
      return messages.filter(msg => msg.senderId === senderId);
    }
    
    return messages;
  }
  
  async getEncryptedMessage(id: number): Promise<EncryptedMessage | undefined> {
    return this.encryptedMessagesList.get(id);
  }
  
  async createEncryptedMessage(message: InsertEncryptedMessage): Promise<EncryptedMessage> {
    return this.createEncryptedMessageInternal(message);
  }
  
  // Security Threat operations
  private createSecurityThreatInternal(insertThreat: InsertSecurityThreat): SecurityThreat {
    const id = this.securityThreatId++;
    const timestamp = insertThreat.timestamp ?? new Date();
    const createdAt = new Date();
    const updatedAt = new Date();
    const accessCodeMasked = insertThreat.accessCodeMasked ?? insertThreat.accessCode.replace(/./g, '*');
    const threatScore = insertThreat.threatScore ?? 0;
    const patternAnalysis = insertThreat.patternAnalysis ?? null;
    const blockedStatus = insertThreat.blockedStatus ?? 'none';
    const userAgent = insertThreat.userAgent ?? null;
    const headers = insertThreat.headers ?? null;
    const geoLocation = insertThreat.geoLocation ?? null;
    const fingerprint = insertThreat.fingerprint ?? null;
    
    const threat: SecurityThreat = {
      id,
      accessCode: insertThreat.accessCode,
      accessCodeMasked,
      timestamp,
      ipAddress: insertThreat.ipAddress,
      userAgent,
      headers,
      geoLocation,
      fingerprint,
      threatScore,
      patternAnalysis,
      blockedStatus,
      createdAt,
      updatedAt
    };
    
    this.securityThreatsList.set(id, threat);
    return threat;
  }
  
  async getSecurityThreats(): Promise<SecurityThreat[]> {
    return Array.from(this.securityThreatsList.values())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
  
  async getSecurityThreat(id: number): Promise<SecurityThreat | undefined> {
    return this.securityThreatsList.get(id);
  }
  
  async createSecurityThreat(threat: InsertSecurityThreat): Promise<SecurityThreat> {
    return this.createSecurityThreatInternal(threat);
  }
  
  async updateSecurityThreatBlockStatus(id: number, blockedStatus: string): Promise<SecurityThreat | undefined> {
    const threat = this.securityThreatsList.get(id);
    if (!threat) return undefined;
    
    const updatedThreat = { 
      ...threat, 
      blockedStatus,
      updatedAt: new Date()
    };
    this.securityThreatsList.set(id, updatedThreat);
    return updatedThreat;
  }
  
  async updateSecurityThreatByIp(ipAddress: string, blockedStatus: string): Promise<SecurityThreat[]> {
    const updatedThreats: SecurityThreat[] = [];
    const now = new Date();
    
    // Convert to array to avoid TypeScript issue with Map.entries() iteration
    Array.from(this.securityThreatsList.entries()).forEach(([id, threat]) => {
      if (threat.ipAddress === ipAddress) {
        const updatedThreat = { 
          ...threat, 
          blockedStatus,
          updatedAt: now
        };
        this.securityThreatsList.set(id, updatedThreat);
        updatedThreats.push(updatedThreat);
      }
    });
    
    return updatedThreats;
  }
  
  // Project Management operations - MemStorage implementations
  private projectsList: Map<number, Project> = new Map();
  private portfoliosList: Map<number, Portfolio> = new Map();
  private wbsItemsList: Map<number, WbsItem> = new Map();
  private resourceAssignmentsList: Map<number, any> = new Map();
  
  async getProjects(): Promise<Project[]> {
    return Array.from(this.projectsList.values());
  }
  
  async getProject(id: number): Promise<Project | undefined> {
    return this.projectsList.get(id);
  }
  
  async getPortfolios(): Promise<Portfolio[]> {
    return Array.from(this.portfoliosList.values());
  }
  
  async getPortfolio(id: number): Promise<Portfolio | undefined> {
    return this.portfoliosList.get(id);
  }
  
  async getWbsItems(projectId?: number): Promise<WbsItem[]> {
    if (projectId) {
      return Array.from(this.wbsItemsList.values())
        .filter(item => item.projectId === projectId);
    }
    return Array.from(this.wbsItemsList.values());
  }
  
  async getResourceAssignments(): Promise<any[]> {
    return Array.from(this.resourceAssignmentsList.values());
  }
  
  // Estimation & Sales operations - MemStorage implementations
  private estimationsList: Map<number, any> = new Map();
  private laborEstimatesList: Map<number, any> = new Map();
  private materialItemsList: Map<number, any> = new Map();
  private erpSettingsList: Map<number, any> = new Map();
  
  async getEstimations(): Promise<any[]> {
    return Array.from(this.estimationsList.values());
  }
  
  async getEstimation(id: number): Promise<any | undefined> {
    return this.estimationsList.get(id);
  }
  
  async getLaborEstimates(estimationId?: number): Promise<any[]> {
    if (estimationId) {
      return Array.from(this.laborEstimatesList.values())
        .filter(item => item.estimationId === estimationId);
    }
    return Array.from(this.laborEstimatesList.values());
  }
  
  async getMaterialItems(estimationId?: number): Promise<any[]> {
    if (estimationId) {
      return Array.from(this.materialItemsList.values())
        .filter(item => item.estimationId === estimationId);
    }
    return Array.from(this.materialItemsList.values());
  }
  
  async getErpEstimationSettings(): Promise<any | undefined> {
    const items = Array.from(this.erpSettingsList.values());
    return items.length > 0 ? items[0] : undefined;
  }
  
  // Behavioral Analysis operations
  async recordBehavioralEvent(event: any): Promise<any> {
    const id = this.behavioralEventId++;
    const behavioralEvent = {
      id,
      ...event,
      timestamp: event.timestamp || new Date()
    };
    this.behavioralEventsList.set(id, behavioralEvent);
    return behavioralEvent;
  }
  
  async getBehavioralEvents(userId?: number, startDate?: Date, endDate?: Date): Promise<any[]> {
    let events = Array.from(this.behavioralEventsList.values());
    
    // Filter by userId if provided
    if (userId !== undefined) {
      events = events.filter(event => event.userId === userId);
    }
    
    // Filter by date range if provided
    if (startDate) {
      events = events.filter(event => new Date(event.timestamp) >= startDate);
    }
    
    if (endDate) {
      events = events.filter(event => new Date(event.timestamp) <= endDate);
    }
    
    return events;
  }
  
  async getBehavioralEvent(id: number): Promise<any | undefined> {
    return this.behavioralEventsList.get(id);
  }
}



export class DrizzleStorage implements IStorage {
  // User operations
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }
  
  async getUser(id: number): Promise<User | undefined> {
    const results = await db.select().from(users).where(eq(users.id, id));
    return results[0];
  }

  // This method is deprecated and will be removed as username is being phased out
  async getUserByUsername(username: string): Promise<User | undefined> {
    // Return undefined since username field no longer exists
    return undefined;
  }

  async getUserByAccessCode(accessCode: string): Promise<User | undefined> {
    const results = await db.select().from(users).where(eq(users.accessCode, accessCode));
    return results[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const results = await db.insert(users).values(user).returning();
    return results[0];
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined> {
    const results = await db.update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return results[0];
  }

  // Team members operations
  async getAllTeamMembers(): Promise<TeamMember[]> {
    return await db.select().from(teamMembers);
  }

  async getTeamMember(id: number): Promise<TeamMember | undefined> {
    const results = await db.select().from(teamMembers).where(eq(teamMembers.id, id));
    return results[0];
  }

  async getTeamMemberByUserId(userId: number): Promise<TeamMember | undefined> {
    const results = await db.select().from(teamMembers).where(eq(teamMembers.userId, userId));
    return results[0];
  }
  
  async getTeamMemberByCodeName(codeName: string): Promise<TeamMember | undefined> {
    const results = await db.select().from(teamMembers).where(eq(teamMembers.codeName, codeName));
    return results[0];
  }

  async createTeamMember(member: InsertTeamMember): Promise<TeamMember> {
    const results = await db.insert(teamMembers).values(member).returning();
    return results[0];
  }

  async updateTeamMemberStatus(id: number, status: string): Promise<TeamMember | undefined> {
    const results = await db.update(teamMembers)
      .set({ status })
      .where(eq(teamMembers.id, id))
      .returning();
    return results[0];
  }

  async updateTeamMember(id: number, updates: Partial<InsertTeamMember>): Promise<TeamMember | undefined> {
    const results = await db.update(teamMembers)
      .set(updates)
      .where(eq(teamMembers.id, id))
      .returning();
    return results[0];
  }

  async deleteTeamMember(id: number): Promise<boolean> {
    const results = await db.delete(teamMembers).where(eq(teamMembers.id, id)).returning();
    return results.length > 0;
  }

  // Development plans operations
  async getDevelopmentPlans(teamMemberId?: number): Promise<DevelopmentPlan[]> {
    if (teamMemberId) {
      return await db.select().from(developmentPlans).where(eq(developmentPlans.teamMemberId, teamMemberId));
    }
    return await db.select().from(developmentPlans);
  }

  async getDevelopmentPlan(id: number): Promise<DevelopmentPlan | undefined> {
    const results = await db.select().from(developmentPlans).where(eq(developmentPlans.id, id));
    return results[0];
  }

  async createDevelopmentPlan(plan: InsertDevelopmentPlan): Promise<DevelopmentPlan> {
    const results = await db.insert(developmentPlans).values(plan).returning();
    return results[0];
  }

  async updateDevelopmentPlan(id: number, updates: Partial<InsertDevelopmentPlan>): Promise<DevelopmentPlan | undefined> {
    const results = await db.update(developmentPlans)
      .set(updates)
      .where(eq(developmentPlans.id, id))
      .returning();
    return results[0];
  }

  async deleteDevelopmentPlan(id: number): Promise<boolean> {
    const results = await db.delete(developmentPlans).where(eq(developmentPlans.id, id)).returning();
    return results.length > 0;
  }

  // Field operations
  async getFieldOperation(id: number): Promise<FieldOperation | undefined> {
    const results = await db.select().from(fieldOperations).where(eq(fieldOperations.id, id));
    return results[0];
  }

  async createFieldOperation(operation: InsertFieldOperation): Promise<FieldOperation> {
    const results = await db.insert(fieldOperations).values(operation).returning();
    return results[0];
  }

  async updateFieldOperation(id: number, updates: Partial<InsertFieldOperation>): Promise<FieldOperation | undefined> {
    const results = await db.update(fieldOperations)
      .set(updates)
      .where(eq(fieldOperations.id, id))
      .returning();
    return results[0];
  }

  async deleteFieldOperation(id: number): Promise<boolean> {
    const results = await db.delete(fieldOperations).where(eq(fieldOperations.id, id)).returning();
    return results.length > 0;
  }

  // Objectives operations
  async getObjectives(): Promise<Objective[]> {
    return await db.select().from(objectives);
  }

  async getObjective(id: number): Promise<Objective | undefined> {
    const results = await db.select().from(objectives).where(eq(objectives.id, id));
    return results[0];
  }

  async createObjective(objective: InsertObjective): Promise<Objective> {
    const results = await db.insert(objectives).values(objective).returning();
    return results[0];
  }

  async updateObjective(id: number, updates: Partial<InsertObjective>): Promise<Objective | undefined> {
    const results = await db.update(objectives)
      .set(updates)
      .where(eq(objectives.id, id))
      .returning();
    return results[0];
  }

  async deleteObjective(id: number): Promise<boolean> {
    const results = await db.delete(objectives).where(eq(objectives.id, id)).returning();
    return results.length > 0;
  }

  // Operation logs operations
  async getOperationLogs(): Promise<OperationLog[]> {
    return await db.select().from(operationLogs).orderBy(desc(operationLogs.id));
  }

  async getOperationLogsByOperator(operatorId: number): Promise<OperationLog[]> {
    return await db.select().from(operationLogs)
      .where(eq(operationLogs.operatorId, operatorId))
      .orderBy(desc(operationLogs.id));
  }

  async createOperationLog(log: InsertOperationLog): Promise<OperationLog> {
    const results = await db.insert(operationLogs).values(log).returning();
    return results[0];
  }

  // Messages operations
  async getMessages(): Promise<Message[]> {
    return await db.select().from(messages).orderBy(desc(messages.id));
  }
  
  async getMessage(id: number): Promise<Message | undefined> {
    const results = await db.select().from(messages).where(eq(messages.id, id));
    return results[0];
  }
  
  async createMessage(message: InsertMessage): Promise<Message> {
    const results = await db.insert(messages).values(message).returning();
    return results[0];
  }

  // ZK Protocol implementations
  async getZkIdentities(userId?: number): Promise<ZkIdentity[]> {
    if (userId) {
      return await db.select().from(zkIdentities).where(eq(zkIdentities.userId, userId));
    }
    return await db.select().from(zkIdentities);
  }

  async getZkIdentity(id: number): Promise<ZkIdentity | undefined> {
    const results = await db.select().from(zkIdentities).where(eq(zkIdentities.id, id));
    return results[0];
  }

  async getZkIdentityByCommitment(commitment: string): Promise<ZkIdentity | undefined> {
    const results = await db.select().from(zkIdentities).where(eq(zkIdentities.identityCommitment, commitment));
    return results[0];
  }

  async createZkIdentity(identity: InsertZkIdentity): Promise<ZkIdentity> {
    const results = await db.insert(zkIdentities).values(identity).returning();
    return results[0];
  }

  async getZkAgentGroups(): Promise<ZkAgentGroup[]> {
    return await db.select().from(zkAgentGroups);
  }

  async getZkAgentGroup(id: number): Promise<ZkAgentGroup | undefined> {
    const results = await db.select().from(zkAgentGroups).where(eq(zkAgentGroups.id, id));
    return results[0];
  }

  async createZkAgentGroup(group: InsertZkAgentGroup): Promise<ZkAgentGroup> {
    const results = await db.insert(zkAgentGroups).values(group).returning();
    return results[0];
  }

  async getZkGroupMemberships(identityId?: number, groupId?: number): Promise<ZkGroupMembership[]> {
    if (identityId && groupId) {
      return await db.select().from(zkGroupMemberships)
        .where(and(
          eq(zkGroupMemberships.identityId, identityId),
          eq(zkGroupMemberships.groupId, groupId)
        ));
    } else if (identityId) {
      return await db.select().from(zkGroupMemberships)
        .where(eq(zkGroupMemberships.identityId, identityId));
    } else if (groupId) {
      return await db.select().from(zkGroupMemberships)
        .where(eq(zkGroupMemberships.groupId, groupId));
    }
    return await db.select().from(zkGroupMemberships);
  }

  async getZkGroupMembership(id: number): Promise<ZkGroupMembership | undefined> {
    const results = await db.select().from(zkGroupMemberships).where(eq(zkGroupMemberships.id, id));
    return results[0];
  }

  async createZkGroupMembership(membership: InsertZkGroupMembership): Promise<ZkGroupMembership> {
    const results = await db.insert(zkGroupMemberships).values(membership).returning();
    return results[0];
  }

  async getZkEngagementRituals(groupId?: number): Promise<ZkEngagementRitual[]> {
    if (groupId) {
      return await db.select().from(zkEngagementRituals)
        .where(eq(zkEngagementRituals.groupId, groupId));
    }
    return await db.select().from(zkEngagementRituals);
  }

  async getZkEngagementRitual(id: number): Promise<ZkEngagementRitual | undefined> {
    const results = await db.select().from(zkEngagementRituals).where(eq(zkEngagementRituals.id, id));
    return results[0];
  }

  async createZkEngagementRitual(ritual: InsertZkEngagementRitual): Promise<ZkEngagementRitual> {
    const results = await db.insert(zkEngagementRituals).values(ritual).returning();
    return results[0];
  }

  async getZkProofSubmissions(ritualId?: number, groupId?: number): Promise<ZkProofSubmission[]> {
    if (ritualId && groupId) {
      return await db.select().from(zkProofSubmissions)
        .where(and(
          eq(zkProofSubmissions.ritualId, ritualId),
          eq(zkProofSubmissions.groupId, groupId)
        ));
    } else if (ritualId) {
      return await db.select().from(zkProofSubmissions)
        .where(eq(zkProofSubmissions.ritualId, ritualId));
    } else if (groupId) {
      return await db.select().from(zkProofSubmissions)
        .where(eq(zkProofSubmissions.groupId, groupId));
    }
    return await db.select().from(zkProofSubmissions);
  }

  async getZkProofSubmission(id: number): Promise<ZkProofSubmission | undefined> {
    const results = await db.select().from(zkProofSubmissions).where(eq(zkProofSubmissions.id, id));
    return results[0];
  }

  async createZkProofSubmission(proof: InsertZkProofSubmission): Promise<ZkProofSubmission> {
    const results = await db.insert(zkProofSubmissions).values(proof).returning();
    return results[0];
  }
  
  async updateZkProofSubmission(id: number, updates: Partial<ZkProofSubmission>): Promise<ZkProofSubmission | undefined> {
    const results = await db.update(zkProofSubmissions)
      .set(updates)
      .where(eq(zkProofSubmissions.id, id))
      .returning();
    return results[0];
  }
  
  // Functions for engagement verification linking
  async updateFieldOperationWithProof(id: number, proofId: number, verificationStatus: string, engagementHash?: string): Promise<FieldOperation | undefined> {
    // Use provided engagement hash or generate one
    const hashToUse = engagementHash || `eng-${Date.now()}-${id}-${proofId}`;
    
    const results = await db.update(fieldOperations)
      .set({ 
        proofId, 
        verificationStatus, 
        engagementHash: hashToUse 
      })
      .where(eq(fieldOperations.id, id))
      .returning();
    return results[0];
  }
  
  async updateDevelopmentPlanWithProof(id: number, proofId: number, verificationStatus: string, engagementHash?: string): Promise<DevelopmentPlan | undefined> {
    // Use provided engagement hash or generate one
    const hashToUse = engagementHash || `eng-${Date.now()}-${id}-${proofId}`;
    
    const results = await db.update(developmentPlans)
      .set({ 
        proofId, 
        verificationStatus, 
        engagementHash: hashToUse 
      })
      .where(eq(developmentPlans.id, id))
      .returning();
    return results[0];
  }

  async getZkBadges(ritualId?: number): Promise<ZkBadge[]> {
    if (ritualId) {
      return await db.select().from(zkBadges)
        .where(eq(zkBadges.ritualId, ritualId));
    }
    return await db.select().from(zkBadges);
  }

  async getZkBadge(id: number): Promise<ZkBadge | undefined> {
    const results = await db.select().from(zkBadges).where(eq(zkBadges.id, id));
    return results[0];
  }

  async createZkBadge(badge: InsertZkBadge): Promise<ZkBadge> {
    const results = await db.insert(zkBadges).values(badge).returning();
    return results[0];
  }

  async getZkBadgeAwards(userId?: number, badgeId?: number): Promise<ZkBadgeAward[]> {
    if (userId && badgeId) {
      return await db.select().from(zkBadgeAwards)
        .where(and(
          eq(zkBadgeAwards.userId, userId),
          eq(zkBadgeAwards.badgeId, badgeId)
        ));
    } else if (userId) {
      return await db.select().from(zkBadgeAwards)
        .where(eq(zkBadgeAwards.userId, userId));
    } else if (badgeId) {
      return await db.select().from(zkBadgeAwards)
        .where(eq(zkBadgeAwards.badgeId, badgeId));
    }
    return await db.select().from(zkBadgeAwards);
  }

  async getZkBadgeAward(id: number): Promise<ZkBadgeAward | undefined> {
    const results = await db.select().from(zkBadgeAwards).where(eq(zkBadgeAwards.id, id));
    return results[0];
  }

  async createZkBadgeAward(award: InsertZkBadgeAward): Promise<ZkBadgeAward> {
    const results = await db.insert(zkBadgeAwards).values(award).returning();
    return results[0];
  }

  async updateZkBadgeAward(id: number, updates: Partial<InsertZkBadgeAward>): Promise<ZkBadgeAward | undefined> {
    const results = await db.update(zkBadgeAwards)
      .set(updates)
      .where(eq(zkBadgeAwards.id, id))
      .returning();
    return results[0];
  }

  // Encrypted messages
  async createEncryptedMessage(message: InsertEncryptedMessage): Promise<EncryptedMessage> {
    const results = await db.insert(encryptedMessages).values(message).returning();
    return results[0];
  }

  async getEncryptedMessages(groupId?: number, senderId?: number): Promise<EncryptedMessage[]> {
    if (groupId && senderId) {
      return await db.select().from(encryptedMessages)
        .where(and(
          eq(encryptedMessages.groupId, groupId),
          eq(encryptedMessages.senderId, senderId)
        ))
        .orderBy(desc(encryptedMessages.createdAt));
    } else if (groupId) {
      return await db.select().from(encryptedMessages)
        .where(eq(encryptedMessages.groupId, groupId))
        .orderBy(desc(encryptedMessages.createdAt));
    } else if (senderId) {
      return await db.select().from(encryptedMessages)
        .where(eq(encryptedMessages.senderId, senderId))
        .orderBy(desc(encryptedMessages.createdAt));
    }
    return await db.select().from(encryptedMessages)
      .orderBy(desc(encryptedMessages.createdAt));
  }

  async getEncryptedMessage(id: number): Promise<EncryptedMessage | undefined> {
    const results = await db.select().from(encryptedMessages).where(eq(encryptedMessages.id, id));
    return results[0];
  }
  
  // Security Threats operations
  async getSecurityThreats(): Promise<SecurityThreat[]> {
    return await db.select().from(securityThreats).orderBy(desc(securityThreats.timestamp));
  }
  
  async getSecurityThreat(id: number): Promise<SecurityThreat | undefined> {
    const results = await db.select().from(securityThreats).where(eq(securityThreats.id, id));
    return results[0];
  }
  
  async createSecurityThreat(threat: InsertSecurityThreat): Promise<SecurityThreat> {
    // Generate masked access code if not provided and set defaults
    const threatToInsert = { 
      ...threat,
      accessCodeMasked: threat.accessCodeMasked ?? threat.accessCode.replace(/./g, '*'),
      timestamp: threat.timestamp ?? new Date(),
      threatScore: threat.threatScore ?? 0,
      blockedStatus: threat.blockedStatus ?? 'none'
    };
    
    const results = await db.insert(securityThreats).values(threatToInsert).returning();
    return results[0];
  }
  
  async updateSecurityThreatBlockStatus(id: number, blockedStatus: string): Promise<SecurityThreat | undefined> {
    const now = new Date();
    const results = await db
      .update(securityThreats)
      .set({ 
        blockedStatus, 
        updatedAt: now 
      })
      .where(eq(securityThreats.id, id))
      .returning();
    return results[0];
  }
  
  async updateSecurityThreatByIp(ipAddress: string, blockedStatus: string): Promise<SecurityThreat[]> {
    const now = new Date();
    const results = await db
      .update(securityThreats)
      .set({ 
        blockedStatus, 
        updatedAt: now 
      })
      .where(eq(securityThreats.ipAddress, ipAddress))
      .returning();
    return results;
  }
  
  // Additional methods required by IStorage that haven't been implemented above
  async getFieldOperations(teamMemberId?: number): Promise<FieldOperation[]> {
    if (teamMemberId) {
      return await db.select().from(fieldOperations)
        .where(eq(fieldOperations.teamMemberId, teamMemberId))
        .orderBy(desc(fieldOperations.id));
    }
    return await db.select().from(fieldOperations).orderBy(desc(fieldOperations.id));
  }
  
  async updateObjectiveProgress(id: number, progress: number): Promise<Objective | undefined> {
    const results = await db.update(objectives)
      .set({ progress })
      .where(eq(objectives.id, id))
      .returning();
    return results[0];
  }
  
  async addOperationLog(log: { operatorId: number; message: string; isAlert: boolean; }): Promise<OperationLog> {
    const results = await db.insert(operationLogs).values({
      operatorId: log.operatorId,
      message: log.message,
      isAlert: log.isAlert,
      timestamp: new Date()
    }).returning();
    return results[0];
  }
  
  async addMessage(message: { senderId: number; content: string; isClassified: boolean; }): Promise<Message> {
    const results = await db.insert(messages).values({
      senderId: message.senderId,
      content: message.content,
      isClassified: message.isClassified,
      timestamp: new Date()
    }).returning();
    return results[0]; 
  }
  
  async updateZkIdentity(id: number, updates: Partial<InsertZkIdentity>): Promise<ZkIdentity | undefined> {
    const results = await db.update(zkIdentities)
      .set(updates)
      .where(eq(zkIdentities.id, id))
      .returning();
    return results[0];
  }
  
  async updateZkAgentGroup(id: number, updates: Partial<InsertZkAgentGroup>): Promise<ZkAgentGroup | undefined> {
    const results = await db.update(zkAgentGroups)
      .set(updates)
      .where(eq(zkAgentGroups.id, id))
      .returning();
    return results[0];
  }
  
  async updateZkGroupMembership(id: number, active: boolean): Promise<ZkGroupMembership | undefined> {
    const results = await db.update(zkGroupMemberships)
      .set({ active })
      .where(eq(zkGroupMemberships.id, id))
      .returning();
    return results[0];
  }
  
  async updateZkEngagementRitual(id: number, updates: Partial<InsertZkEngagementRitual>): Promise<ZkEngagementRitual | undefined> {
    const results = await db.update(zkEngagementRituals)
      .set(updates)
      .where(eq(zkEngagementRituals.id, id))
      .returning();
    return results[0];
  }
  
  async getZkProofSubmissionByNullifierHash(nullifierHash: string): Promise<ZkProofSubmission | undefined> {
    const results = await db.select().from(zkProofSubmissions)
      .where(eq(zkProofSubmissions.nullifierHash, nullifierHash));
    return results[0];
  }
  
  async verifyZkProofSubmission(id: number, verified: boolean): Promise<ZkProofSubmission | undefined> {
    const results = await db.update(zkProofSubmissions)
      .set({ verified })
      .where(eq(zkProofSubmissions.id, id))
      .returning();
    return results[0];
  }
  
  async updateZkBadge(id: number, updates: Partial<InsertZkBadge>): Promise<ZkBadge | undefined> {
    const results = await db.update(zkBadges)
      .set(updates)
      .where(eq(zkBadges.id, id))
      .returning();
    return results[0];
  }

  // Project Management operations
  async getProjects(): Promise<Project[]> {
    try {
      // Attempt to fetch from the projects table, if it exists
      return await db.select().from(projects);
    } catch (error) {
      console.warn('Projects table may not exist yet:', error);
      // Return empty array if table doesn't exist
      return [];
    }
  }

  async getProject(id: number): Promise<Project | undefined> {
    try {
      const results = await db.select().from(projects).where(eq(projects.id, id));
      return results[0];
    } catch (error) {
      console.warn('Projects table may not exist yet:', error);
      return undefined;
    }
  }

  async getPortfolios(): Promise<Portfolio[]> {
    try {
      return await db.select().from(portfolios);
    } catch (error) {
      console.warn('Portfolios table may not exist yet:', error);
      return [];
    }
  }

  async getPortfolio(id: number): Promise<Portfolio | undefined> {
    try {
      const results = await db.select().from(portfolios).where(eq(portfolios.id, id));
      return results[0];
    } catch (error) {
      console.warn('Portfolios table may not exist yet:', error);
      return undefined;
    }
  }

  async getWbsItems(projectId?: number): Promise<any[]> {
    try {
      if (projectId) {
        return await db.select().from(wbsItems).where(eq(wbsItems.projectId, projectId));
      }
      return await db.select().from(wbsItems);
    } catch (error) {
      console.warn('WBS Items table may not exist yet:', error);
      return [];
    }
  }

  async getResourceAssignments(): Promise<any[]> {
    try {
      return await db.select().from(resourceAssignments);
    } catch (error) {
      console.warn('Resource Assignments table may not exist yet:', error);
      return [];
    }
  }

  // Estimation & Sales operations
  async getEstimations(): Promise<any[]> {
    try {
      return await db.select().from(estimations);
    } catch (error) {
      console.warn('Estimations table may not exist yet:', error);
      return [];
    }
  }

  async getEstimation(id: number): Promise<any | undefined> {
    try {
      const results = await db.select().from(estimations).where(eq(estimations.id, id));
      return results[0];
    } catch (error) {
      console.warn('Estimations table may not exist yet:', error);
      return undefined;
    }
  }

  async getLaborEstimates(estimationId?: number): Promise<any[]> {
    try {
      if (estimationId) {
        return await db.select().from(laborEstimates).where(eq(laborEstimates.estimationId, estimationId));
      }
      return await db.select().from(laborEstimates);
    } catch (error) {
      console.warn('Labor Estimates table may not exist yet:', error);
      return [];
    }
  }

  async getMaterialItems(estimationId?: number): Promise<any[]> {
    try {
      if (estimationId) {
        return await db.select().from(materialItems).where(eq(materialItems.estimationId, estimationId));
      }
      return await db.select().from(materialItems);
    } catch (error) {
      console.warn('Material Items table may not exist yet:', error);
      return [];
    }
  }

  async getErpEstimationSettings(): Promise<any | undefined> {
    try {
      const results = await db.select().from(erpEstimationSettings);
      return results[0];
    } catch (error) {
      console.warn('ERP Estimation Settings table may not exist yet:', error);
      return undefined;
    }
  }
  
  // Behavioral Analysis operations
  async recordBehavioralEvent(event: any): Promise<any> {
    try {
      // Use the pool directly for SQL queries
      const result = await pool.query(
        `INSERT INTO behavioral_events 
         (user_id, event_type, timestamp, details, ip_address, user_agent, session_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          event.userId,
          event.eventType,
          event.timestamp || new Date(),
          JSON.stringify(event.details || {}),
          event.ipAddress,
          event.userAgent,
          event.sessionId || null
        ]
      );
      
      return result.rows[0];
    } catch (error) {
      console.error('Error recording behavioral event:', error);
      throw error;
    }
  }
  
  async getBehavioralEvents(userId?: number, startDate?: Date, endDate?: Date): Promise<any[]> {
    try {
      let query = 'SELECT * FROM behavioral_events WHERE 1=1';
      const params: any[] = [];
      let paramCounter = 1;
      
      // Add userId filter if provided
      if (userId !== undefined) {
        params.push(userId);
        query += ` AND user_id = $${paramCounter++}`;
      }
      
      // Add date range filters if provided
      if (startDate) {
        params.push(startDate);
        query += ` AND timestamp >= $${paramCounter++}`;
      }
      
      if (endDate) {
        params.push(endDate);
        query += ` AND timestamp <= $${paramCounter++}`;
      }
      
      // Order by timestamp descending (most recent first)
      query += ' ORDER BY timestamp DESC';
      
      const result = await pool.query(query, params);
      
      // Parse JSON strings in details field if needed
      return result.rows.map(row => {
        if (row.details && typeof row.details === 'string') {
          try {
            row.details = JSON.parse(row.details);
          } catch (e) {
            row.details = {};
          }
        }
        return row;
      });
    } catch (error) {
      console.error('Error getting behavioral events:', error);
      return [];
    }
  }
  
  async getBehavioralEvent(id: number): Promise<any | undefined> {
    try {
      const result = await pool.query('SELECT * FROM behavioral_events WHERE id = $1', [id]);
      
      if (result.rows.length === 0) return undefined;
      
      const row = result.rows[0];
      
      // Parse JSON string in details field if needed
      if (row.details && typeof row.details === 'string') {
        try {
          row.details = JSON.parse(row.details);
        } catch (e) {
          row.details = {};
        }
      }
      
      return row;
    } catch (error) {
      console.error('Error getting behavioral event:', error);
      return undefined;
    }
  }
}

// Initialize storage with Drizzle ORM using the PostgreSQL database
// This will persist data across server restarts
export const storage = new DrizzleStorage();

// If you need to revert to MemStorage for any reason, use this line instead:
// export const storage = new MemStorage();
