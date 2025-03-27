import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name").notNull(),
  status: text("status").default("offline").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

// Feed items table
export const feedItems = pgTable("feed_items", {
  id: serial("id").primaryKey(),
  agent: text("agent").notNull(),
  agentInitials: text("agent_initials").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  message: text("message").notNull(),
  type: text("type").default("standard").notNull(),
  progress: integer("progress"),
  actions: jsonb("actions"),
  reference: text("reference"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertFeedItemSchema = createInsertSchema(feedItems).omit({
  id: true,
  createdAt: true,
});

// Team members table
export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  status: text("status").default("offline").notNull(),
  lastActive: timestamp("last_active").defaultNow().notNull(),
});

export const insertTeamMemberSchema = createInsertSchema(teamMembers).omit({
  id: true,
});

// Mission objectives table
export const missionObjectives = pgTable("mission_objectives", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").default("standard").notNull(),
  progress: integer("progress").default(0).notNull(),
  level: integer("level").default(1).notNull(),
  deadline: timestamp("deadline").notNull(),
  isCompleted: boolean("is_completed").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMissionObjectiveSchema = createInsertSchema(missionObjectives).omit({
  id: true,
  createdAt: true,
});

// Situational map nodes
export const mapNodes = pgTable("map_nodes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").default("standard").notNull(),
  x: text("x").notNull(), // Stored as text for precision
  y: text("y").notNull(), // Stored as text for precision
  size: text("size").notNull(), // Stored as text for precision
});

export const insertMapNodeSchema = createInsertSchema(mapNodes).omit({
  id: true,
});

// Situational map connections
export const mapConnections = pgTable("map_connections", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").notNull(),
  targetId: integer("target_id").notNull(),
  type: text("type").default("standard").notNull(),
});

export const insertMapConnectionSchema = createInsertSchema(mapConnections).omit({
  id: true,
});

// Chat messages
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  sender: text("sender").notNull(),
  content: text("content").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  encrypted: boolean("encrypted").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  timestamp: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type FeedItem = typeof feedItems.$inferSelect;
export type InsertFeedItem = z.infer<typeof insertFeedItemSchema>;

export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;

export type MissionObjective = typeof missionObjectives.$inferSelect;
export type InsertMissionObjective = z.infer<typeof insertMissionObjectiveSchema>;

export type MapNode = typeof mapNodes.$inferSelect;
export type InsertMapNode = z.infer<typeof insertMapNodeSchema>;

export type MapConnection = typeof mapConnections.$inferSelect;
export type InsertMapConnection = z.infer<typeof insertMapConnectionSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
