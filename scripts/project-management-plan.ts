/**
 * Project Management Implementation Plan
 * 
 * This script outlines the required database schema updates, routes, and UI components
 * needed to implement the project management functionality based on the WBS Template analysis.
 */

/**
 * DATABASE SCHEMA UPDATES
 * 
 * 1. Add Project table
 * 2. Add WBS Item (Task) table
 * 3. Update TeamMember table to include roles
 * 4. Add ERP Integration tables
 * 5. Add Portfolio table
 */

import { pgTable, text, serial, integer, boolean, timestamp, decimal, date, varchar, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/**
 * Project table
 * Top-level container for WBS items, representing a complete project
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

/**
 * Portfolio table
 * Collection of projects for rollup views
 */
export const portfolios = pgTable("portfolios", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdById: integer("created_by_id").references(() => users.id).notNull(),
});

/**
 * WBS Items table
 * Hierarchical task structure within a project, represents the Work Breakdown Structure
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

/**
 * WBS Dependencies table
 * Represents dependencies between WBS Items (e.g., Finish-to-Start)
 */
export const wbsDependencies = pgTable("wbs_dependencies", {
  id: serial("id").primaryKey(),
  predecessorId: integer("predecessor_id").references(() => wbsItems.id).notNull(),
  successorId: integer("successor_id").references(() => wbsItems.id).notNull(),
  type: text("type").notNull().default("FINISH_TO_START"), // FINISH_TO_START, START_TO_START, FINISH_TO_FINISH, START_TO_FINISH
  lag: integer("lag").default(0), // Lag in days
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * ERP Integration table
 * Configures connections to external ERP systems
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

/**
 * ERP Sync Logs table
 * Tracks synchronization events with external systems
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

/**
 * ROUTES TO BE IMPLEMENTED
 * 
 * Project Management API Endpoints:
 * 
 * 1. /api/projects - CRUD operations for projects
 * 2. /api/projects/:id/wbs - Get full WBS structure for a project
 * 3. /api/wbs-items - CRUD operations for WBS items
 * 4. /api/portfolios - CRUD operations for portfolios
 * 5. /api/erp-integrations - CRUD operations for ERP integrations
 * 6. /api/projects/:id/export-gantt - Export Gantt chart
 * 7. /api/projects/:id/sync-erp - Trigger ERP synchronization
 */

/**
 * UI COMPONENTS TO BE IMPLEMENTED
 * 
 * 1. Project Management Dashboard
 *    - Project list/grid
 *    - Portfolio rollup view
 *    - Status overview
 * 
 * 2. Project Detail View
 *    - WBS hierarchical table view
 *    - Gantt chart visualization
 *    - Resource assignment view
 *    - Progress tracking
 * 
 * 3. Task Management
 *    - Task detail view/edit
 *    - Task dependencies
 *    - Resource assignment
 * 
 * 4. ERP Integration Configuration
 *    - Connection setup
 *    - Sync history
 *    - Manual sync triggers
 * 
 * 5. Export Features
 *    - Gantt chart export
 *    - WBS export
 *    - Portfolio reports
 */

/**
 * INTEGRATION POINTS
 * 
 * 1. Hours from ERP
 *    - Scheduled sync jobs
 *    - API connectors to fetch actual hours
 *    - Mapping of WBS items to ERP tasks
 * 
 * 2. Resource Management
 *    - Assign team members with PM or Engineer roles
 *    - Track resource allocation and availability
 * 
 * 3. Portfolio Management
 *    - Roll up project data to portfolio level
 *    - Aggregate metrics across multiple projects
 */

/**
 * IMPLEMENTATION PHASES
 * 
 * Phase 1: Core Project Management
 * - Database schema updates for projects and WBS items
 * - Basic CRUD operations for projects and tasks
 * - Simple Gantt chart view
 * 
 * Phase 2: Resource Management
 * - Add PM and Engineer role designations
 * - Resource assignment to tasks
 * - Resource utilization reporting
 * 
 * Phase 3: ERP Integration
 * - ERP connection configuration
 * - Actual hours synchronization
 * - Planned hours synchronization
 * 
 * Phase 4: Portfolio Management
 * - WBS rollup to portfolio level
 * - Portfolio dashboards
 * - Cross-project reporting
 */