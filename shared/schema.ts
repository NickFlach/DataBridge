import { pgTable, text, serial, integer, boolean, timestamp, json, varchar, jsonb, date, decimal, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// User table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username"), // Make nullable for our simplified authentication
  password: text("password").notNull(),
  accessCode: text("access_code").notNull().unique(),
  role: text("role")
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  accessCode: true,
  role: true
});

// Team member table
export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  role: text("role").notNull(),
  status: text("status").notNull().default("offline"),
  initials: text("initials").notNull(),
  color: text("color").notNull(),
  codeName: text("code_name"),
  clearanceLevel: text("clearance_level").default("LEVEL_1"),
  specialization: text("specialization"),
  fieldExperience: integer("field_experience").default(0),
  activeDeployment: boolean("active_deployment").default(false),
  // Project Management roles
  isProjectManager: boolean("is_project_manager").default(false),
  isEngineer: boolean("is_engineer").default(false)
});

export const insertTeamMemberSchema = createInsertSchema(teamMembers).pick({
  userId: true,
  role: true,
  status: true,
  initials: true,
  color: true,
  codeName: true,
  clearanceLevel: true,
  specialization: true,
  fieldExperience: true,
  activeDeployment: true,
  isProjectManager: true,
  isEngineer: true
});

// Operation logs table
export const operationLogs = pgTable("operation_logs", {
  id: serial("id").primaryKey(),
  operatorId: integer("operator_id").references(() => users.id),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  message: text("message").notNull(),
  isAlert: boolean("is_alert").notNull().default(false)
});

export const insertOperationLogSchema = createInsertSchema(operationLogs).pick({
  operatorId: true,
  message: true,
  isAlert: true
});

// Objectives table
export const objectives = pgTable("objectives", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  progress: integer("progress").notNull().default(0),
  priority: text("priority").notNull(),
  assignedToId: integer("assigned_to_id").references(() => users.id)
});

export const insertObjectiveSchema = createInsertSchema(objectives).pick({
  description: true,
  progress: true,
  priority: true,
  assignedToId: true
});

// Development Plans table
export const developmentPlans = pgTable("development_plans", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id).notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  startDate: timestamp("start_date").notNull().defaultNow(),
  targetDate: timestamp("target_date"),
  status: text("status").notNull().default("PENDING"),
  skillCategory: text("skill_category").notNull(),
  priority: text("priority").notNull().default("MEDIUM"),
  feedback: text("feedback"),
  completionPercentage: integer("completion_percentage").notNull().default(0),
  // Zero-Knowledge Engagement Verification fields
  proofId: integer("proof_id").references(() => zkProofSubmissions.id),
  engagementHash: text("engagement_hash"), // Stores hash of engagement proof
  verificationStatus: text("verification_status") // Status of verification (PENDING, VERIFIED, REJECTED)
});

export const insertDevelopmentPlanSchema = createInsertSchema(developmentPlans).pick({
  teamMemberId: true,
  title: true,
  description: true,
  startDate: true,
  targetDate: true, 
  status: true,
  skillCategory: true,
  priority: true,
  feedback: true,
  completionPercentage: true,
  proofId: true,
  engagementHash: true,
  verificationStatus: true
});

// Field Operations table for tracking agent deployments
export const fieldOperations = pgTable("field_operations", {
  id: serial("id").primaryKey(),
  codeName: text("code_name").notNull(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id).notNull(),
  description: text("description").notNull(),
  location: text("location"),
  startDate: timestamp("start_date").notNull().defaultNow(),
  endDate: timestamp("end_date"),
  status: text("status").notNull().default("ACTIVE"),
  securityLevel: text("security_level").notNull().default("LEVEL_3"),
  notes: text("notes"),
  // Zero-Knowledge Engagement Verification fields
  proofId: integer("proof_id").references(() => zkProofSubmissions.id),
  engagementHash: text("engagement_hash"), // Stores hash of engagement proof
  verificationStatus: text("verification_status") // Status of verification (PENDING, VERIFIED, REJECTED)
});

export const insertFieldOperationSchema = createInsertSchema(fieldOperations).pick({
  codeName: true,
  teamMemberId: true,
  description: true,
  location: true,
  startDate: true,
  endDate: true,
  status: true,
  securityLevel: true,
  notes: true,
  proofId: true,
  engagementHash: true,
  verificationStatus: true
});

// Messages table
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  isClassified: boolean("is_classified").notNull().default(false)
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  senderId: true,
  content: true,
  isClassified: true
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;
export type TeamMember = typeof teamMembers.$inferSelect;

export type InsertOperationLog = z.infer<typeof insertOperationLogSchema>;
export type OperationLog = typeof operationLogs.$inferSelect;

export type InsertObjective = z.infer<typeof insertObjectiveSchema>;
export type Objective = typeof objectives.$inferSelect;

export type InsertDevelopmentPlan = z.infer<typeof insertDevelopmentPlanSchema>;
export type DevelopmentPlan = typeof developmentPlans.$inferSelect;

export type InsertFieldOperation = z.infer<typeof insertFieldOperationSchema>;
export type FieldOperation = typeof fieldOperations.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Zero-Knowledge Proof Engagement Protocol tables

// Agent Identity Commitments table (stores the ZK identity commitments)
export const zkIdentities = pgTable("zk_identities", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  identityCommitment: text("identity_commitment").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  enabled: boolean("enabled").notNull().default(true),
  // In production, we securely store encrypted identity components
  // These are required for secure proof generation
  identityTrapdoor: text("identity_trapdoor"),
  identityNullifier: text("identity_nullifier")
});

export const insertZkIdentitySchema = createInsertSchema(zkIdentities).pick({
  userId: true,
  identityCommitment: true,
  enabled: true,
  createdAt: true,
  identityTrapdoor: true,
  identityNullifier: true
});

// ZK Agent Groups table (groups of agents who can prove membership)
export const zkAgentGroups = pgTable("zk_agent_groups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  root: text("root").notNull(),  // Merkle root of the group
  depth: integer("depth").notNull().default(20),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  adminId: integer("admin_id").references(() => users.id).notNull(),
  groupType: text("group_type").notNull().default("OPERATIONAL"),
  memberCount: integer("member_count").notNull().default(0)
});

export const insertZkAgentGroupSchema = createInsertSchema(zkAgentGroups).pick({
  name: true,
  description: true,
  root: true,
  depth: true,
  adminId: true,
  groupType: true
});

// ZK Agent Group Memberships table (links identities to groups)
export const zkGroupMemberships = pgTable("zk_group_memberships", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").references(() => zkAgentGroups.id).notNull(),
  identityId: integer("identity_id").references(() => zkIdentities.id).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  active: boolean("active").notNull().default(true),
  index: integer("index").notNull(), // Index in the Merkle tree
});

export const insertZkGroupMembershipSchema = createInsertSchema(zkGroupMemberships).pick({
  groupId: true,
  identityId: true,
  active: true,
  index: true
});

// ZK Engagement Rituals table (tasks that need ZK verification)
export const zkEngagementRituals = pgTable("zk_engagement_rituals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  verificationCircuit: text("verification_circuit").notNull(), // Type of ZK circuit to use
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  groupId: integer("group_id").references(() => zkAgentGroups.id).notNull(),
  frequency: text("frequency").notNull().default("DAILY"),
  challenge: text("challenge"), // Optional additional challenge data
  requireLocation: boolean("require_location").notNull().default(false),
  requireTime: boolean("require_time").notNull().default(true),
  privacyLevel: text("privacy_level").notNull().default("HIGH")
});

export const insertZkEngagementRitualSchema = createInsertSchema(zkEngagementRituals).pick({
  name: true,
  description: true,
  verificationCircuit: true,
  groupId: true,
  frequency: true,
  challenge: true,
  requireLocation: true,
  requireTime: true,
  privacyLevel: true
});

// ZK Proof Submissions table (completed ZK proofs by agents)
export const zkProofSubmissions = pgTable("zk_proof_submissions", {
  id: serial("id").primaryKey(),
  ritualId: integer("ritual_id").references(() => zkEngagementRituals.id).notNull(),
  groupId: integer("group_id").references(() => zkAgentGroups.id).notNull(),
  proof: text("proof").notNull(), // The ZK proof data
  publicSignals: text("public_signals").notNull(), // Public signals included in proof
  nullifierHash: text("nullifier_hash").notNull().unique(), // Prevents double-submission
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  verified: boolean("verified").notNull().default(false),
  verifiedAt: timestamp("verified_at"),
  verifierChallengeHash: text("verifier_challenge_hash"), // Optional challenge data 
  metadata: json("metadata") // Additional proof metadata as needed
});

export const insertZkProofSubmissionSchema = createInsertSchema(zkProofSubmissions).pick({
  ritualId: true,
  groupId: true,
  proof: true,
  publicSignals: true,
  nullifierHash: true,
  verifierChallengeHash: true,
  metadata: true
});

// ZK Badges table (visual representations of verified engagement)
export const zkBadges = pgTable("zk_badges", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  ritualId: integer("ritual_id").references(() => zkEngagementRituals.id),
  requiredProofs: integer("required_proofs").notNull().default(1),
  rarity: text("rarity").notNull().default("COMMON"),
  metadata: json("metadata")
});

export const insertZkBadgeSchema = createInsertSchema(zkBadges).pick({
  name: true,
  description: true,
  imageUrl: true,
  ritualId: true,
  requiredProofs: true,
  rarity: true,
  metadata: true
});

// ZK Agent Badge Awards table (links badges to agents who earned them)
export const zkBadgeAwards = pgTable("zk_badge_awards", {
  id: serial("id").primaryKey(),
  badgeId: integer("badge_id").references(() => zkBadges.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  awardedAt: timestamp("awarded_at").notNull().defaultNow(),
  proofCount: integer("proof_count").notNull().default(1),
  publiclyVisible: boolean("publicly_visible").notNull().default(true)
});

export const insertZkBadgeAwardSchema = createInsertSchema(zkBadgeAwards).pick({
  badgeId: true,
  userId: true,
  proofCount: true,
  publiclyVisible: true
});

// Encrypted Messages table for secure agent-to-agent communication
export const encryptedMessages = pgTable("encrypted_messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").references(() => zkIdentities.id).notNull(),
  groupId: integer("group_id").references(() => zkAgentGroups.id).notNull(),
  encryptedContent: text("encrypted_content").notNull(),
  iv: text("iv").notNull(),
  ephemPublicKey: text("ephem_public_key").notNull(),
  mac: text("mac").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  messageType: text("message_type").notNull().default("OPERATIONAL"),
  threadId: text("thread_id"),
  priority: text("priority").default("MEDIUM")
});

export const insertEncryptedMessageSchema = createInsertSchema(encryptedMessages).pick({
  senderId: true,
  groupId: true,
  encryptedContent: true,
  iv: true,
  ephemPublicKey: true,
  mac: true,
  messageType: true,
  threadId: true,
  priority: true
});

// Types for ZK Engagement Protocol
export type InsertZkIdentity = z.infer<typeof insertZkIdentitySchema>;
export type ZkIdentity = typeof zkIdentities.$inferSelect;

export type InsertZkAgentGroup = z.infer<typeof insertZkAgentGroupSchema>;
export type ZkAgentGroup = typeof zkAgentGroups.$inferSelect;

export type InsertZkGroupMembership = z.infer<typeof insertZkGroupMembershipSchema>;
export type ZkGroupMembership = typeof zkGroupMemberships.$inferSelect;

export type InsertZkEngagementRitual = z.infer<typeof insertZkEngagementRitualSchema>;
export type ZkEngagementRitual = typeof zkEngagementRituals.$inferSelect;

export type InsertZkProofSubmission = z.infer<typeof insertZkProofSubmissionSchema>;
export type ZkProofSubmission = typeof zkProofSubmissions.$inferSelect;

export type InsertZkBadge = z.infer<typeof insertZkBadgeSchema>;
export type ZkBadge = typeof zkBadges.$inferSelect;

export type InsertZkBadgeAward = z.infer<typeof insertZkBadgeAwardSchema>;
export type ZkBadgeAward = typeof zkBadgeAwards.$inferSelect;

export type InsertEncryptedMessage = z.infer<typeof insertEncryptedMessageSchema>;
export type EncryptedMessage = typeof encryptedMessages.$inferSelect;

// Security threats table for storing authentication attempts and threat analysis
export const securityThreats = pgTable("security_threats", {
  id: serial("id").primaryKey(),
  accessCode: text("access_code").notNull(),
  accessCodeMasked: text("access_code_masked"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent"),
  headers: jsonb("headers"),
  geoLocation: jsonb("geo_location"),
  fingerprint: text("fingerprint"),
  threatScore: integer("threat_score"),
  patternAnalysis: text("pattern_analysis"),
  blockedStatus: text("blocked_status").default("none"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow()
});

export const insertSecurityThreatSchema = createInsertSchema(securityThreats).pick({
  accessCode: true,
  accessCodeMasked: true,
  timestamp: true,
  ipAddress: true,
  userAgent: true,
  headers: true,
  geoLocation: true,
  fingerprint: true,
  threatScore: true,
  patternAnalysis: true,
  blockedStatus: true
});

export type InsertSecurityThreat = z.infer<typeof insertSecurityThreatSchema>;
export type SecurityThreat = typeof securityThreats.$inferSelect;

// Project Management Schema

/**
 * Portfolio table - Collection of projects for rollup views
 */
export const portfolios = pgTable("portfolios", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdById: integer("created_by_id").references(() => users.id).notNull(),
});

export const insertPortfolioSchema = createInsertSchema(portfolios).pick({
  name: true,
  description: true,
  createdById: true
});

/**
 * Project table - Top-level container for WBS items
 */
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: text("status").notNull().default("PLANNING"), // PLANNING, ACTIVE, COMPLETED, ON_HOLD, CANCELLED
  portfolioId: integer("portfolio_id").references(() => portfolios.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdById: integer("created_by_id").references(() => users.id).notNull(),
  lastUpdatedById: integer("last_updated_by_id").references(() => users.id).notNull(),
});

export const insertProjectSchema = createInsertSchema(projects).pick({
  name: true,
  description: true,
  startDate: true,
  endDate: true,
  status: true,
  portfolioId: true,
  createdById: true,
  lastUpdatedById: true
});

/**
 * WBS Items table - Hierarchical task structure within a project
 */
export const wbsItems = pgTable("wbs_items", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id).notNull(),
  parentId: integer("parent_id").references(() => wbsItems.id), // Self-reference for hierarchy
  name: text("name").notNull(),
  wbsNumber: text("wbs_number").notNull(), // e.g., "1.2.3"
  description: text("description"),
  
  // Resource assignment
  assignedToId: integer("assigned_to_id").references(() => teamMembers.id),
  
  // Timing
  startDate: date("start_date"),
  endDate: date("end_date"),
  duration: integer("duration"), // Duration in days
  
  // Hours
  plannedHours: decimal("planned_hours", { precision: 10, scale: 2 }).default("0"),
  actualHours: decimal("actual_hours", { precision: 10, scale: 2 }).default("0"),
  etcHours: decimal("etc_hours", { precision: 10, scale: 2 }).default("0"), // Estimate To Complete
  
  // Status
  progress: decimal("progress", { precision: 5, scale: 2 }).default("0"), // 0-1 percentage complete
  status: text("status").notNull().default("NOT_STARTED"), // NOT_STARTED, IN_PROGRESS, COMPLETED, BLOCKED
  
  // Metadata
  isWbsSummary: boolean("is_wbs_summary").default(false), // Is this a summary/parent item?
  isIndependentOfParent: boolean("is_independent_of_parent").default(false), // For Gantt dependency control
  
  // External integrations
  erpTaskId: text("erp_task_id"), // Reference to external ERP system
  
  // Tracking
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertWbsItemSchema = createInsertSchema(wbsItems).pick({
  projectId: true,
  parentId: true,
  name: true,
  wbsNumber: true,
  description: true,
  assignedToId: true,
  startDate: true,
  endDate: true,
  duration: true,
  plannedHours: true,
  actualHours: true,
  etcHours: true,
  progress: true,
  status: true,
  isWbsSummary: true,
  isIndependentOfParent: true,
  erpTaskId: true
});

/**
 * WBS Dependencies table - Task dependencies for Gantt charts
 */
export const wbsDependencies = pgTable("wbs_dependencies", {
  id: serial("id").primaryKey(),
  predecessorId: integer("predecessor_id").references(() => wbsItems.id).notNull(),
  successorId: integer("successor_id").references(() => wbsItems.id).notNull(),
  type: text("type").notNull().default("FINISH_TO_START"), // FINISH_TO_START, START_TO_START, FINISH_TO_FINISH, START_TO_FINISH
  lag: integer("lag").default(0), // Lag in days
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertWbsDependencySchema = createInsertSchema(wbsDependencies).pick({
  predecessorId: true,
  successorId: true,
  type: true,
  lag: true
});

/**
 * ERP Integration table - Connection to external ERP systems
 */
export const erpIntegrations = pgTable("erp_integrations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // Type of ERP system (e.g., "SAP", "Oracle", "Custom")
  apiUrl: text("api_url"),
  apiKey: text("api_key"),
  syncFrequency: text("sync_frequency").default("DAILY"), // HOURLY, DAILY, WEEKLY, MANUAL
  lastSyncTime: timestamp("last_sync_time"),
  settings: jsonb("settings"), // JSON configuration for the integration
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertErpIntegrationSchema = createInsertSchema(erpIntegrations).pick({
  name: true,
  type: true,
  apiUrl: true,
  apiKey: true,
  syncFrequency: true,
  settings: true,
  isActive: true
});

/**
 * ERP Sync Logs table - Track synchronization events
 */
export const erpSyncLogs = pgTable("erp_sync_logs", {
  id: serial("id").primaryKey(),
  integrationId: integer("integration_id").references(() => erpIntegrations.id).notNull(),
  syncTime: timestamp("sync_time").notNull().defaultNow(),
  status: text("status").notNull(), // SUCCESS, PARTIAL, FAILED
  itemsProcessed: integer("items_processed").default(0),
  itemsSucceeded: integer("items_succeeded").default(0),
  itemsFailed: integer("items_failed").default(0),
  errors: jsonb("errors"),
  details: jsonb("details"),
});

export const insertErpSyncLogSchema = createInsertSchema(erpSyncLogs).pick({
  integrationId: true,
  syncTime: true,
  status: true,
  itemsProcessed: true,
  itemsSucceeded: true,
  itemsFailed: true,
  errors: true,
  details: true
});

// Project Management Types
export type InsertPortfolio = z.infer<typeof insertPortfolioSchema>;
export type Portfolio = typeof portfolios.$inferSelect;

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

export type InsertWbsItem = z.infer<typeof insertWbsItemSchema>;
export type WbsItem = typeof wbsItems.$inferSelect;

export type InsertWbsDependency = z.infer<typeof insertWbsDependencySchema>;
export type WbsDependency = typeof wbsDependencies.$inferSelect;

export type InsertErpIntegration = z.infer<typeof insertErpIntegrationSchema>;
export type ErpIntegration = typeof erpIntegrations.$inferSelect;

export type InsertErpSyncLog = z.infer<typeof insertErpSyncLogSchema>;
export type ErpSyncLog = typeof erpSyncLogs.$inferSelect;

// Estimation & Sales Schema

// Estimation status enum
export const estimationStatusEnum = pgEnum('estimation_status', [
  'draft', 'in_review', 'approved', 'rejected', 'sent_to_client', 'accepted', 'declined'
]);

// Role types for labor resources
export const roleTypeEnum = pgEnum('role_type', [
  'senior_project_manager', 'project_manager', 'associate_project_manager', 
  'solution_architect', 'principal_engineer', 'senior_engineer',
  'engineer', 'principal_designer', 'senior_designer',
  'designer', 'project_assistant', 'associate_intern', 'panel_shop'
]);

// Integration status for ERP systems
export const integrationStatusEnum = pgEnum('integration_status', [
  'pending', 'in_progress', 'completed', 'failed'
]);

/**
 * Main estimation model representing a client estimate
 */
export const estimations = pgTable("estimations", {
  id: serial("id").primaryKey(),
  projectName: text("project_name").notNull(),
  clientName: text("client_name").notNull(),
  estimationNumber: varchar("estimation_number", { length: 50 }).notNull(),
  description: text("description"),
  status: estimationStatusEnum("status").default('draft'),
  totalLaborHours: decimal("total_labor_hours", { precision: 10, scale: 2 }).default('0'),
  totalLaborCost: decimal("total_labor_cost", { precision: 10, scale: 2 }).default('0'),
  totalMaterialCost: decimal("total_material_cost", { precision: 10, scale: 2 }).default('0'),
  totalSubcontractCost: decimal("total_subcontract_cost", { precision: 10, scale: 2 }).default('0'),
  totalTravelCost: decimal("total_travel_cost", { precision: 10, scale: 2 }).default('0'),
  markup: decimal("markup", { precision: 5, scale: 2 }).default('0'),
  contingency: decimal("contingency", { precision: 5, scale: 2 }).default('0'),
  totalEstimatedCost: decimal("total_estimated_cost", { precision: 12, scale: 2 }).default('0'),
  estimatedStartDate: timestamp("estimated_start_date"),
  estimatedEndDate: timestamp("estimated_end_date"),
  estimatedDuration: integer("estimated_duration"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").notNull(),
  accountingCode: varchar("accounting_code", { length: 100 }),
  erpIntegrationStatus: integrationStatusEnum("erp_integration_status").default('pending'),
  erpJobNumber: varchar("erp_job_number", { length: 100 }),
  acumaticaExportDate: timestamp("acumatica_export_date"),
});

export const insertEstimationSchema = createInsertSchema(estimations).pick({
  projectName: true,
  clientName: true,
  estimationNumber: true,
  description: true,
  status: true,
  totalLaborHours: true,
  totalLaborCost: true,
  totalMaterialCost: true,
  totalSubcontractCost: true,
  totalTravelCost: true,
  markup: true,
  contingency: true,
  totalEstimatedCost: true,
  estimatedStartDate: true,
  estimatedEndDate: true,
  estimatedDuration: true,
  createdBy: true,
  accountingCode: true,
  erpIntegrationStatus: true,
  erpJobNumber: true,
  acumaticaExportDate: true
});

/**
 * Labor estimates for each task within an estimation
 */
export const laborEstimates = pgTable("labor_estimates", {
  id: serial("id").primaryKey(),
  estimationId: integer("estimation_id").notNull().references(() => estimations.id, { onDelete: 'cascade' }),
  costCode: integer("cost_code"),
  taskDescription: text("task_description").notNull(),
  roleType: roleTypeEnum("role_type").notNull(),
  hours: decimal("hours", { precision: 8, scale: 2 }).default('0'),
  rate: decimal("rate", { precision: 10, scale: 2 }),
  lineTotal: decimal("line_total", { precision: 12, scale: 2 }).default('0'),
  sortOrder: integer("sort_order").default(0),
  notes: text("notes"),
  isHeading: boolean("is_heading").default(false),
  parentTaskId: integer("parent_task_id"),
});

export const insertLaborEstimateSchema = createInsertSchema(laborEstimates).pick({
  estimationId: true,
  costCode: true,
  taskDescription: true,
  roleType: true,
  hours: true,
  rate: true,
  lineTotal: true,
  sortOrder: true,
  notes: true,
  isHeading: true,
  parentTaskId: true
});

/**
 * Material items for an estimation
 */
export const materialItems = pgTable("material_items", {
  id: serial("id").primaryKey(),
  estimationId: integer("estimation_id").notNull().references(() => estimations.id, { onDelete: 'cascade' }),
  itemNumber: varchar("item_number", { length: 100 }),
  description: text("description").notNull(),
  manufacturer: varchar("manufacturer", { length: 200 }),
  model: varchar("model", { length: 200 }),
  quantity: integer("quantity").default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).default('0'),
  extendedPrice: decimal("extended_price", { precision: 12, scale: 2 }).default('0'),
  category: varchar("category", { length: 100 }),
  notes: text("notes"),
  costCode: integer("cost_code"),
});

export const insertMaterialItemSchema = createInsertSchema(materialItems).pick({
  estimationId: true,
  itemNumber: true,
  description: true,
  manufacturer: true,
  model: true,
  quantity: true,
  unitPrice: true,
  extendedPrice: true,
  category: true,
  notes: true,
  costCode: true
});

/**
 * Subcontract items for an estimation
 */
export const subcontractItems = pgTable("subcontract_items", {
  id: serial("id").primaryKey(),
  estimationId: integer("estimation_id").notNull().references(() => estimations.id, { onDelete: 'cascade' }),
  vendor: varchar("vendor", { length: 200 }),
  description: text("description").notNull(),
  costCode: integer("cost_code"),
  amount: decimal("amount", { precision: 12, scale: 2 }).default('0'),
  notes: text("notes"),
});

export const insertSubcontractItemSchema = createInsertSchema(subcontractItems).pick({
  estimationId: true,
  vendor: true,
  description: true,
  costCode: true,
  amount: true,
  notes: true
});

/**
 * Travel expenses for an estimation
 */
export const travelExpenses = pgTable("travel_expenses", {
  id: serial("id").primaryKey(),
  estimationId: integer("estimation_id").notNull().references(() => estimations.id, { onDelete: 'cascade' }),
  expenseType: varchar("expense_type", { length: 100 }).notNull(),
  description: text("description").notNull(),
  quantity: integer("quantity").default(1),
  unitCost: decimal("unit_cost", { precision: 10, scale: 2 }).default('0'),
  totalCost: decimal("total_cost", { precision: 12, scale: 2 }).default('0'),
  costCode: integer("cost_code"),
  notes: text("notes"),
});

export const insertTravelExpenseSchema = createInsertSchema(travelExpenses).pick({
  estimationId: true,
  expenseType: true,
  description: true,
  quantity: true,
  unitCost: true,
  totalCost: true,
  costCode: true,
  notes: true
});

/**
 * Price by task breakdown
 */
export const taskPricing = pgTable("task_pricing", {
  id: serial("id").primaryKey(),
  estimationId: integer("estimation_id").notNull().references(() => estimations.id, { onDelete: 'cascade' }),
  taskName: varchar("task_name", { length: 200 }).notNull(),
  costCode: integer("cost_code"),
  laborCost: decimal("labor_cost", { precision: 12, scale: 2 }).default('0'),
  materialCost: decimal("material_cost", { precision: 12, scale: 2 }).default('0'),
  subcontractCost: decimal("subcontract_cost", { precision: 12, scale: 2 }).default('0'),
  travelCost: decimal("travel_cost", { precision: 12, scale: 2 }).default('0'),
  totalCost: decimal("total_cost", { precision: 12, scale: 2 }).default('0'),
  markup: decimal("markup", { precision: 5, scale: 2 }).default('0'),
  sellingPrice: decimal("selling_price", { precision: 12, scale: 2 }).default('0'),
});

export const insertTaskPricingSchema = createInsertSchema(taskPricing).pick({
  estimationId: true,
  taskName: true,
  costCode: true,
  laborCost: true,
  materialCost: true,
  subcontractCost: true,
  travelCost: true,
  totalCost: true,
  markup: true,
  sellingPrice: true
});

/**
 * ERP Integration configurations for estimations
 */
export const erpEstimationSettings = pgTable("erp_estimation_settings", {
  id: serial("id").primaryKey(),
  systemName: varchar("system_name", { length: 100 }).notNull(),
  connectionString: text("connection_string"),
  username: varchar("username", { length: 100 }),
  isDefault: boolean("is_default").default(false),
  lastSyncDate: timestamp("last_sync_date"),
  mappingConfig: text("mapping_config"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertErpEstimationSettingSchema = createInsertSchema(erpEstimationSettings).pick({
  systemName: true,
  connectionString: true,
  username: true,
  isDefault: true,
  lastSyncDate: true,
  mappingConfig: true,
  isActive: true
});

/**
 * ERP Export logs for estimations
 */
export const erpEstimationExports = pgTable("erp_estimation_exports", {
  id: serial("id").primaryKey(),
  estimationId: integer("estimation_id").notNull().references(() => estimations.id),
  erpSystemId: integer("erp_system_id").references(() => erpEstimationSettings.id),
  exportDate: timestamp("export_date").defaultNow(),
  status: varchar("status", { length: 50 }).notNull(),
  message: text("message"),
  responseData: text("response_data"),
  jobNumber: varchar("job_number", { length: 100 }),
});

export const insertErpEstimationExportSchema = createInsertSchema(erpEstimationExports).pick({
  estimationId: true,
  erpSystemId: true,
  exportDate: true,
  status: true,
  message: true,
  responseData: true,
  jobNumber: true
});

// Define relations
export const estimationsRelations = relations(estimations, ({ many }) => ({
  laborEstimates: many(laborEstimates),
  materialItems: many(materialItems),
  subcontractItems: many(subcontractItems),
  travelExpenses: many(travelExpenses),
  taskPricing: many(taskPricing),
  erpExports: many(erpEstimationExports),
}));

// Types for Estimation & Sales
export type InsertEstimation = z.infer<typeof insertEstimationSchema>;
export type Estimation = typeof estimations.$inferSelect;

export type InsertLaborEstimate = z.infer<typeof insertLaborEstimateSchema>;
export type LaborEstimate = typeof laborEstimates.$inferSelect;

export type InsertMaterialItem = z.infer<typeof insertMaterialItemSchema>;
export type MaterialItem = typeof materialItems.$inferSelect;

export type InsertSubcontractItem = z.infer<typeof insertSubcontractItemSchema>;
export type SubcontractItem = typeof subcontractItems.$inferSelect;

export type InsertTravelExpense = z.infer<typeof insertTravelExpenseSchema>;
export type TravelExpense = typeof travelExpenses.$inferSelect;

export type InsertTaskPricing = z.infer<typeof insertTaskPricingSchema>;
export type TaskPricing = typeof taskPricing.$inferSelect;

export type InsertErpEstimationSetting = z.infer<typeof insertErpEstimationSettingSchema>;
export type ErpEstimationSetting = typeof erpEstimationSettings.$inferSelect;

export type InsertErpEstimationExport = z.infer<typeof insertErpEstimationExportSchema>;
export type ErpEstimationExport = typeof erpEstimationExports.$inferSelect;

/**
 * Resource Management Schema
 * 
 * Tables to support resource management functionality including:
 * - Resource assignments to projects
 * - Resource skills tracking
 * - Resource availability calendar
 */

// Resource assignment status enum
export const resourceAssignmentStatusEnum = pgEnum('resource_assignment_status', [
  'PROPOSED', 'ACTIVE', 'COMPLETED', 'ON_HOLD', 'CANCELLED'
]);

// Skill proficiency level enum
export const skillProficiencyEnum = pgEnum('skill_proficiency', [
  'BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'
]);

// Resource calendar event type enum
export const resourceCalendarEventTypeEnum = pgEnum('resource_calendar_event_type', [
  'PTO', 'TRAINING', 'PROJECT_WORK', 'MEETING', 'UNAVAILABLE', 'OTHER'
]);

// Resource assignments table - links team members to projects with role and utilization info
export const resourceAssignments = pgTable("resource_assignments", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id).notNull(),
  projectId: integer("project_id").references(() => projects.id).notNull(),
  roleType: text("role_type").notNull(), // e.g., project_manager, engineer, etc.
  utilizationPercentage: integer("utilization_percentage").notNull().default(100),
  assignedAt: timestamp("assigned_at").notNull().defaultNow(),
  startDate: date("start_date"),
  endDate: date("end_date"),
  status: text("status").notNull().default("ACTIVE"),
  billable: boolean("billable").notNull().default(true),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
  approvedById: integer("approved_by_id").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Resource skills table - tracks skills and proficiency for team members
export const resourceSkills = pgTable("resource_skills", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id).notNull(),
  skillName: text("skill_name").notNull(),
  proficiencyLevel: text("proficiency_level").notNull().default("INTERMEDIATE"),
  yearsExperience: integer("years_experience"),
  certified: boolean("certified").notNull().default(false),
  certificationName: text("certification_name"),
  certificationDate: date("certification_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Resource calendar table - tracks availability and time off
export const resourceCalendars = pgTable("resource_calendars", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id).notNull(),
  eventType: text("event_type").notNull(),
  eventName: text("event_name").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isAllDay: boolean("is_all_day").notNull().default(false),
  isRecurring: boolean("is_recurring").notNull().default(false),
  recurrencePattern: text("recurrence_pattern"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Create insert schemas
export const insertResourceAssignmentSchema = createInsertSchema(resourceAssignments).pick({
  teamMemberId: true,
  projectId: true,
  roleType: true,
  utilizationPercentage: true,
  assignedAt: true,
  startDate: true,
  endDate: true,
  status: true,
  billable: true,
  hourlyRate: true,
  approvedById: true,
  notes: true
});

export const insertResourceSkillSchema = createInsertSchema(resourceSkills).pick({
  teamMemberId: true,
  skillName: true,
  proficiencyLevel: true,
  yearsExperience: true,
  certified: true,
  certificationName: true,
  certificationDate: true,
  notes: true
});

export const insertResourceCalendarSchema = createInsertSchema(resourceCalendars).pick({
  teamMemberId: true,
  eventType: true,
  eventName: true,
  startDate: true,
  endDate: true,
  isAllDay: true,
  isRecurring: true,
  recurrencePattern: true,
  notes: true
});

// Define relations
export const resourceAssignmentsRelations = relations(resourceAssignments, ({ one }) => ({
  teamMember: one(teamMembers, {
    fields: [resourceAssignments.teamMemberId],
    references: [teamMembers.id]
  }),
  project: one(projects, {
    fields: [resourceAssignments.projectId],
    references: [projects.id]
  }),
  approvedBy: one(users, {
    fields: [resourceAssignments.approvedById],
    references: [users.id]
  })
}));

export const resourceSkillsRelations = relations(resourceSkills, ({ one }) => ({
  teamMember: one(teamMembers, {
    fields: [resourceSkills.teamMemberId],
    references: [teamMembers.id]
  })
}));

export const resourceCalendarsRelations = relations(resourceCalendars, ({ one }) => ({
  teamMember: one(teamMembers, {
    fields: [resourceCalendars.teamMemberId],
    references: [teamMembers.id]
  })
}));

// Add relations to teamMembers
export const teamMembersRelations = relations(teamMembers, ({ many }) => ({
  resourceAssignments: many(resourceAssignments),
  resourceSkills: many(resourceSkills),
  resourceCalendars: many(resourceCalendars)
}));

// Add relations to projects
export const projectsRelations = relations(projects, ({ many }) => ({
  resourceAssignments: many(resourceAssignments)
}));

// Types for resource management
export type InsertResourceAssignment = z.infer<typeof insertResourceAssignmentSchema>;
export type ResourceAssignment = typeof resourceAssignments.$inferSelect;

export type InsertResourceSkill = z.infer<typeof insertResourceSkillSchema>;
export type ResourceSkill = typeof resourceSkills.$inferSelect;

export type InsertResourceCalendar = z.infer<typeof insertResourceCalendarSchema>;
export type ResourceCalendar = typeof resourceCalendars.$inferSelect;
