import { 
  users, type User, type InsertUser,
  teamMembers, type TeamMember, type InsertTeamMember,
  operationLogs, type OperationLog, type InsertOperationLog,
  objectives, type Objective, type InsertObjective,
  developmentPlans, type DevelopmentPlan, type InsertDevelopmentPlan,
  fieldOperations, type FieldOperation, type InsertFieldOperation,
  messages, type Message, type InsertMessage
} from "@shared/schema";

// Storage interface with all required CRUD operations
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByAccessCode(accessCode: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Team members operations
  getAllTeamMembers(): Promise<TeamMember[]>;
  getTeamMember(id: number): Promise<TeamMember | undefined>;
  getTeamMemberByUserId(userId: number): Promise<TeamMember | undefined>;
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
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private teamMembers: Map<number, TeamMember>;
  private opLogs: Map<number, OperationLog>;
  private objectivesList: Map<number, Objective>;
  private developmentPlansList: Map<number, DevelopmentPlan>;
  private fieldOperationsList: Map<number, FieldOperation>;
  private messagesList: Map<number, Message>;
  
  private userId: number;
  private teamMemberId: number;
  private opLogId: number;
  private objectiveId: number;
  private devPlanId: number;
  private fieldOpId: number;
  private messageId: number;

  constructor() {
    this.users = new Map();
    this.teamMembers = new Map();
    this.opLogs = new Map();
    this.objectivesList = new Map();
    this.developmentPlansList = new Map();
    this.fieldOperationsList = new Map();
    this.messagesList = new Map();
    
    this.userId = 1;
    this.teamMemberId = 1;
    this.opLogId = 1;
    this.objectiveId = 1;
    this.devPlanId = 1;
    this.fieldOpId = 1;
    this.messageId = 1;
    
    // Add some initial data
    this.initializeData();
  }
  
  private initializeData() {
    // Create sample users
    const admin = this.createUserInternal({
      username: "admin",
      password: "admin123",
      accessCode: "1234",
      role: "Administrator"
    });
    
    const analyst = this.createUserInternal({
      username: "analyst",
      password: "analyst123",
      accessCode: "5678",
      role: "Analyst"
    });
    
    const operator = this.createUserInternal({
      username: "operator",
      password: "operator123",
      accessCode: "9012",
      role: "Operator"
    });
    
    // Create team members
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
      activeDeployment: false
    });
    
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
      activeDeployment: false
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
      activeDeployment: true
    });
    
    // Create sample objectives
    this.createObjectiveInternal({
      description: "Monitor pipeline system performance",
      progress: 75,
      priority: "HIGH",
      assignedToId: admin.id
    });
    
    this.createObjectiveInternal({
      description: "Analyze production data anomalies",
      progress: 30,
      priority: "MEDIUM",
      assignedToId: analyst.id
    });
    
    this.createObjectiveInternal({
      description: "Review security protocols",
      progress: 10,
      priority: "HIGH",
      assignedToId: operator.id
    });
    
    // Add sample development plans
    this.createDevelopmentPlanInternal({
      teamMemberId: adminMember.id,
      title: "Advanced Cryptographic Methods",
      description: "Training in quantum-resistant cryptographic algorithms",
      skillCategory: "SECURITY",
      priority: "HIGH",
      status: "IN_PROGRESS",
      completionPercentage: 45,
      startDate: new Date(),
      targetDate: new Date(new Date().setMonth(new Date().getMonth() + 3))
    });
    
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
    
    // Add sample field operations
    this.createFieldOperationInternal({
      teamMemberId: operatorMember.id,
      codeName: "BLACKBIRD",
      description: "Infrastructure assessment at North Facility",
      location: "SECTOR-7",
      status: "ACTIVE",
      securityLevel: "LEVEL_4",
      startDate: new Date(),
      endDate: new Date(new Date().setDate(new Date().getDate() + 5)),
      notes: "Potential vulnerabilities identified in east wing access systems"
    });
    
    this.createFieldOperationInternal({
      teamMemberId: analystMember.id,
      codeName: "BLUE_STREAM",
      description: "Remote data collection from offshore site",
      location: "OFFSHORE-12",
      status: "PENDING",
      securityLevel: "LEVEL_3",
      startDate: new Date(new Date().setDate(new Date().getDate() + 10)),
      notes: "Weather conditions may impact operation timeline"
    });
    
    // Add sample operation logs
    this.addOperationLogInternal({
      operatorId: admin.id,
      message: "System startup initiated",
      isAlert: false
    });
    
    this.addOperationLogInternal({
      operatorId: analyst.id,
      message: "Anomaly detected in sector 7",
      isAlert: true
    });
    
    // Add sample messages
    this.addMessageInternal({
      senderId: admin.id,
      content: "Team briefing at 0900",
      isClassified: false
    });
    
    this.addMessageInternal({
      senderId: analyst.id,
      content: "classified data shows potential breach in sector 12",
      isClassified: true
    });
  }
  
  private createUserInternal(insertUser: InsertUser): User {
    const id = this.userId++;
    // Ensure role is not undefined (convert to null if it's undefined)
    const role = insertUser.role === undefined ? null : insertUser.role;
    const user: User = { 
      id,
      username: insertUser.username,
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
      activeDeployment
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
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }
  
  async getUserByAccessCode(accessCode: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.accessCode === accessCode,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    return this.createUserInternal(insertUser);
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
      completionPercentage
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
      notes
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
}

export const storage = new MemStorage();
