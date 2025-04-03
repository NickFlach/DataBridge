import { pgTable, text, serial, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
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
  activeDeployment: boolean("active_deployment").default(false)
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
  activeDeployment: true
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
  completionPercentage: integer("completion_percentage").notNull().default(0)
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
  completionPercentage: true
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
  notes: text("notes")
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
  notes: true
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
