/**
 * Add Resource Management Schema
 * 
 * This script updates the database schema to add resource management tables
 * for tracking team member assignments to projects and their utilization.
 */
import { db, pool } from "../server/db";
import { pg } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import {
  projects,
  teamMembers,
  users,
  wbsItems,
  // New tables
  resourceAssignments,
  resourceSkills,
  resourceCalendars,
  // Insert schemas and types
  InsertResourceAssignment,
  InsertResourceSkill,
  InsertResourceCalendar
} from "../shared/schema";

/**
 * Add resource management schema to the database
 */
async function addResourceManagementSchema() {
  console.log("Starting resource management schema update...");

  try {
    // Create the resource assignments table if it doesn't exist
    await db.execute(pg`
      CREATE TABLE IF NOT EXISTS resource_assignments (
        id SERIAL PRIMARY KEY,
        team_member_id INTEGER NOT NULL REFERENCES team_members(id),
        project_id INTEGER NOT NULL REFERENCES projects(id),
        role_type TEXT NOT NULL,
        utilization_percentage INTEGER NOT NULL DEFAULT 100,
        assigned_at TIMESTAMP NOT NULL DEFAULT NOW(),
        start_date DATE,
        end_date DATE,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        billable BOOLEAN NOT NULL DEFAULT TRUE,
        hourly_rate DECIMAL(10, 2),
        approved_by_id INTEGER REFERENCES users(id),
        notes TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE(team_member_id, project_id, role_type)
      )
    `);
    console.log("Resource assignments table created or verified");

    // Create the resource skills table if it doesn't exist
    await db.execute(pg`
      CREATE TABLE IF NOT EXISTS resource_skills (
        id SERIAL PRIMARY KEY,
        team_member_id INTEGER NOT NULL REFERENCES team_members(id),
        skill_name TEXT NOT NULL,
        proficiency_level TEXT NOT NULL DEFAULT 'INTERMEDIATE',
        years_experience INTEGER,
        certified BOOLEAN NOT NULL DEFAULT FALSE,
        certification_name TEXT,
        certification_date DATE,
        notes TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
        UNIQUE(team_member_id, skill_name)
      )
    `);
    console.log("Resource skills table created or verified");

    // Create the resource calendars table if it doesn't exist
    await db.execute(pg`
      CREATE TABLE IF NOT EXISTS resource_calendars (
        id SERIAL PRIMARY KEY,
        team_member_id INTEGER NOT NULL REFERENCES team_members(id),
        event_type TEXT NOT NULL,
        event_name TEXT NOT NULL,
        start_date TIMESTAMP NOT NULL,
        end_date TIMESTAMP NOT NULL,
        is_all_day BOOLEAN NOT NULL DEFAULT FALSE,
        is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
        recurrence_pattern TEXT,
        notes TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
    console.log("Resource calendars table created or verified");

    console.log("Resource management schema update completed successfully");
  } catch (error) {
    console.error("Error adding resource management schema:", error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run the script if executed directly
if (require.main === module) {
  addResourceManagementSchema()
    .then(() => {
      console.log("Resource management schema update completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Resource management schema update failed:", error);
      process.exit(1);
    });
}

export { addResourceManagementSchema };