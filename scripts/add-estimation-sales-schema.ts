/**
 * Add Estimation & Sales Schema
 * 
 * This script updates the database schema to add estimation and sales tables
 * based on the TMPL Project X Estimate and Job Setup template analysis.
 */

import { db } from "../server/db";
import { pgTable, serial, text, integer, decimal, varchar, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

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
  estimationNumber: varchar("estimation_number", { length: 50 }).notNull().unique(),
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

/**
 * ERP Integration configurations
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

/**
 * ERP Export logs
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

/**
 * Define relations between tables
 */
export const estimationsRelations = relations(estimations, ({ many }) => ({
  laborEstimates: many(laborEstimates),
  materialItems: many(materialItems),
  subcontractItems: many(subcontractItems),
  travelExpenses: many(travelExpenses),
  taskPricing: many(taskPricing),
  erpExports: many(erpEstimationExports),
}));

export const laborEstimatesRelations = relations(laborEstimates, ({ one }) => ({
  estimation: one(estimations, {
    fields: [laborEstimates.estimationId],
    references: [estimations.id],
  }),
}));

export const materialItemsRelations = relations(materialItems, ({ one }) => ({
  estimation: one(estimations, {
    fields: [materialItems.estimationId],
    references: [estimations.id],
  }),
}));

export const subcontractItemsRelations = relations(subcontractItems, ({ one }) => ({
  estimation: one(estimations, {
    fields: [subcontractItems.estimationId],
    references: [estimations.id],
  }),
}));

export const travelExpensesRelations = relations(travelExpenses, ({ one }) => ({
  estimation: one(estimations, {
    fields: [travelExpenses.estimationId],
    references: [estimations.id],
  }),
}));

export const taskPricingRelations = relations(taskPricing, ({ one }) => ({
  estimation: one(estimations, {
    fields: [taskPricing.estimationId],
    references: [estimations.id],
  }),
}));

export const erpEstimationExportsRelations = relations(erpEstimationExports, ({ one }) => ({
  estimation: one(estimations, {
    fields: [erpEstimationExports.estimationId],
    references: [estimations.id],
  }),
  erpSystem: one(erpEstimationSettings, {
    fields: [erpEstimationExports.erpSystemId],
    references: [erpEstimationSettings.id],
  }),
}));

/**
 * Add the estimation and sales schema to the database
 */
async function addEstimationSalesSchema() {
  try {
    console.log("Adding Estimation & Sales schema to database...");
    
    // Create the enums first
    await db.execute(estimationStatusEnum.schema);
    await db.execute(roleTypeEnum.schema);
    await db.execute(integrationStatusEnum.schema);
    
    // Create the tables
    await db.execute(`
      CREATE TABLE IF NOT EXISTS estimations (
        id SERIAL PRIMARY KEY,
        project_name TEXT NOT NULL,
        client_name TEXT NOT NULL,
        estimation_number VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        status estimation_status DEFAULT 'draft',
        total_labor_hours DECIMAL(10,2) DEFAULT 0,
        total_labor_cost DECIMAL(10,2) DEFAULT 0,
        total_material_cost DECIMAL(10,2) DEFAULT 0,
        total_subcontract_cost DECIMAL(10,2) DEFAULT 0,
        total_travel_cost DECIMAL(10,2) DEFAULT 0,
        markup DECIMAL(5,2) DEFAULT 0,
        contingency DECIMAL(5,2) DEFAULT 0,
        total_estimated_cost DECIMAL(12,2) DEFAULT 0,
        estimated_start_date TIMESTAMP,
        estimated_end_date TIMESTAMP,
        estimated_duration INTEGER,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        created_by INTEGER NOT NULL,
        accounting_code VARCHAR(100),
        erp_integration_status integration_status DEFAULT 'pending',
        erp_job_number VARCHAR(100),
        acumatica_export_date TIMESTAMP
      )
    `);
    
    await db.execute(`
      CREATE TABLE IF NOT EXISTS labor_estimates (
        id SERIAL PRIMARY KEY,
        estimation_id INTEGER NOT NULL REFERENCES estimations(id) ON DELETE CASCADE,
        cost_code INTEGER,
        task_description TEXT NOT NULL,
        role_type role_type NOT NULL,
        hours DECIMAL(8,2) DEFAULT 0,
        rate DECIMAL(10,2),
        line_total DECIMAL(12,2) DEFAULT 0,
        sort_order INTEGER DEFAULT 0,
        notes TEXT,
        is_heading BOOLEAN DEFAULT FALSE,
        parent_task_id INTEGER
      )
    `);
    
    await db.execute(`
      CREATE TABLE IF NOT EXISTS material_items (
        id SERIAL PRIMARY KEY,
        estimation_id INTEGER NOT NULL REFERENCES estimations(id) ON DELETE CASCADE,
        item_number VARCHAR(100),
        description TEXT NOT NULL,
        manufacturer VARCHAR(200),
        model VARCHAR(200),
        quantity INTEGER DEFAULT 1,
        unit_price DECIMAL(10,2) DEFAULT 0,
        extended_price DECIMAL(12,2) DEFAULT 0,
        category VARCHAR(100),
        notes TEXT,
        cost_code INTEGER
      )
    `);
    
    await db.execute(`
      CREATE TABLE IF NOT EXISTS subcontract_items (
        id SERIAL PRIMARY KEY,
        estimation_id INTEGER NOT NULL REFERENCES estimations(id) ON DELETE CASCADE,
        vendor VARCHAR(200),
        description TEXT NOT NULL,
        cost_code INTEGER,
        amount DECIMAL(12,2) DEFAULT 0,
        notes TEXT
      )
    `);
    
    await db.execute(`
      CREATE TABLE IF NOT EXISTS travel_expenses (
        id SERIAL PRIMARY KEY,
        estimation_id INTEGER NOT NULL REFERENCES estimations(id) ON DELETE CASCADE,
        expense_type VARCHAR(100) NOT NULL,
        description TEXT NOT NULL,
        quantity INTEGER DEFAULT 1,
        unit_cost DECIMAL(10,2) DEFAULT 0,
        total_cost DECIMAL(12,2) DEFAULT 0,
        cost_code INTEGER,
        notes TEXT
      )
    `);
    
    await db.execute(`
      CREATE TABLE IF NOT EXISTS task_pricing (
        id SERIAL PRIMARY KEY,
        estimation_id INTEGER NOT NULL REFERENCES estimations(id) ON DELETE CASCADE,
        task_name VARCHAR(200) NOT NULL,
        cost_code INTEGER,
        labor_cost DECIMAL(12,2) DEFAULT 0,
        material_cost DECIMAL(12,2) DEFAULT 0,
        subcontract_cost DECIMAL(12,2) DEFAULT 0,
        travel_cost DECIMAL(12,2) DEFAULT 0,
        total_cost DECIMAL(12,2) DEFAULT 0,
        markup DECIMAL(5,2) DEFAULT 0,
        selling_price DECIMAL(12,2) DEFAULT 0
      )
    `);
    
    await db.execute(`
      CREATE TABLE IF NOT EXISTS erp_estimation_settings (
        id SERIAL PRIMARY KEY,
        system_name VARCHAR(100) NOT NULL,
        connection_string TEXT,
        username VARCHAR(100),
        is_default BOOLEAN DEFAULT FALSE,
        last_sync_date TIMESTAMP,
        mapping_config TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    
    await db.execute(`
      CREATE TABLE IF NOT EXISTS erp_estimation_exports (
        id SERIAL PRIMARY KEY,
        estimation_id INTEGER NOT NULL REFERENCES estimations(id),
        erp_system_id INTEGER REFERENCES erp_estimation_settings(id),
        export_date TIMESTAMP DEFAULT NOW(),
        status VARCHAR(50) NOT NULL,
        message TEXT,
        response_data TEXT,
        job_number VARCHAR(100)
      )
    `);
    
    console.log("Estimation & Sales schema added successfully!");
    
  } catch (error) {
    console.error("Error adding Estimation & Sales schema:", error);
    throw error;
  }
}

// Run the function if this file is executed directly
if (require.main === module) {
  addEstimationSalesSchema()
    .then(() => {
      console.log("Estimation & Sales schema addition completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Error:", error);
      process.exit(1);
    });
}

export { addEstimationSalesSchema };