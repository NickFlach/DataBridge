import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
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
  color: text("color").notNull()
});

export const insertTeamMemberSchema = createInsertSchema(teamMembers).pick({
  userId: true,
  role: true,
  status: true,
  initials: true,
  color: true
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

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
