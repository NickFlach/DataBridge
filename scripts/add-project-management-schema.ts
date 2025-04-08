/**
 * Add Project Management Schema
 * 
 * This script updates the database schema to add project management tables based on WBS Template analysis.
 */

import pkg from 'pg';
const { Pool } = pkg;
import { sql } from 'drizzle-orm';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function addProjectManagementSchema() {
  try {
    console.log('Adding project management schema to database...');
    
    // Create portfolios table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS portfolios (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        created_by_id INTEGER NOT NULL REFERENCES users(id)
      );
    `);
    console.log('Created portfolios table');
    
    // Create projects table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        start_date DATE NOT NULL,
        end_date DATE,
        status TEXT NOT NULL DEFAULT 'PLANNING',
        portfolio_id INTEGER REFERENCES portfolios(id),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        created_by_id INTEGER NOT NULL REFERENCES users(id),
        last_updated_by_id INTEGER NOT NULL REFERENCES users(id)
      );
    `);
    console.log('Created projects table');
    
    // Create wbs_items table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS wbs_items (
        id SERIAL PRIMARY KEY,
        project_id INTEGER NOT NULL REFERENCES projects(id),
        parent_id INTEGER REFERENCES wbs_items(id),
        name TEXT NOT NULL,
        wbs_number TEXT NOT NULL,
        description TEXT,
        assigned_to_id INTEGER REFERENCES team_members(id),
        start_date DATE,
        end_date DATE,
        duration INTEGER,
        planned_hours DECIMAL(10,2) DEFAULT '0',
        actual_hours DECIMAL(10,2) DEFAULT '0',
        etc_hours DECIMAL(10,2) DEFAULT '0',
        progress DECIMAL(5,2) DEFAULT '0',
        status TEXT NOT NULL DEFAULT 'NOT_STARTED',
        is_wbs_summary BOOLEAN DEFAULT false,
        is_independent_of_parent BOOLEAN DEFAULT false,
        erp_task_id TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('Created wbs_items table');
    
    // Create wbs_dependencies table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS wbs_dependencies (
        id SERIAL PRIMARY KEY,
        predecessor_id INTEGER NOT NULL REFERENCES wbs_items(id),
        successor_id INTEGER NOT NULL REFERENCES wbs_items(id),
        type TEXT NOT NULL DEFAULT 'FINISH_TO_START',
        lag INTEGER DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('Created wbs_dependencies table');
    
    // Create erp_integrations table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS erp_integrations (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        api_url TEXT,
        api_key TEXT,
        sync_frequency TEXT DEFAULT 'DAILY',
        last_sync_time TIMESTAMP,
        settings JSONB,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    console.log('Created erp_integrations table');
    
    // Create erp_sync_logs table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS erp_sync_logs (
        id SERIAL PRIMARY KEY,
        integration_id INTEGER NOT NULL REFERENCES erp_integrations(id),
        sync_time TIMESTAMP NOT NULL DEFAULT NOW(),
        status TEXT NOT NULL,
        items_processed INTEGER DEFAULT 0,
        items_succeeded INTEGER DEFAULT 0,
        items_failed INTEGER DEFAULT 0,
        errors JSONB,
        details JSONB
      );
    `);
    console.log('Created erp_sync_logs table');
    
    // Update team_members table to add project-related roles
    await pool.query(`
      ALTER TABLE team_members
      ADD COLUMN IF NOT EXISTS is_project_manager BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS is_engineer BOOLEAN DEFAULT false;
    `);
    console.log('Updated team_members table with project roles');

    console.log('Project management schema creation completed successfully!');
  } catch (error) {
    console.error('Error adding project management schema:', error);
  } finally {
    await pool.end();
  }
}

// Run the function to add schema
addProjectManagementSchema();