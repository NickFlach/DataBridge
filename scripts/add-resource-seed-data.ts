/**
 * Add Resource Management Seed Data
 * 
 * This script adds Project Manager and Engineer designations to existing team members
 * and creates sample projects for demonstration purposes.
 */

import { db } from '../server/db';
import { sql } from 'drizzle-orm';

async function addTeamMemberDesignations() {
  console.log('Adding Project Manager and Engineer designations to team members...');
  
  try {
    // First, add the is_project_manager and is_engineer columns if they don't exist
    await db.execute(sql`
      ALTER TABLE team_members 
      ADD COLUMN IF NOT EXISTS is_project_manager BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS is_engineer BOOLEAN DEFAULT FALSE
    `);
    
    console.log('Team members table updated with PM and Engineer flags');
    
    // Get current team members
    const teamMembers = await db.execute(sql`
      SELECT id, initials, role FROM team_members
    `);
    
    console.log(`Found ${teamMembers.rows.length} team members to update`);
    
    // Update specific team members as Project Managers
    // Designate team members with "Lead" or "Manager" in their role as Project Managers
    await db.execute(sql`
      UPDATE team_members
      SET is_project_manager = TRUE
      WHERE role LIKE '%Lead%' OR role LIKE '%Manager%' OR role LIKE '%Director%'
    `);
    
    // Designate team members with "Engineer", "Developer", "Technician" in their role as Engineers
    await db.execute(sql`
      UPDATE team_members
      SET is_engineer = TRUE
      WHERE role LIKE '%Engineer%' OR role LIKE '%Developer%' OR role LIKE '%Technician%' OR role LIKE '%Analyst%'
    `);
    
    // For demonstration, ensure we have at least one PM and one Engineer
    await db.execute(sql`
      UPDATE team_members
      SET is_project_manager = TRUE, role = 'Project Manager'
      WHERE id = 1
    `);
    
    await db.execute(sql`
      UPDATE team_members
      SET is_engineer = TRUE, role = 'Senior Engineer'
      WHERE id = 2
    `);
    
    // Get updated team members
    const updatedTeamMembers = await db.execute(sql`
      SELECT id, initials, role, is_project_manager, is_engineer FROM team_members
    `);
    
    console.log('Updated team members:');
    console.log(updatedTeamMembers.rows);
    
    console.log('Team member designations updated successfully');
  } catch (error) {
    console.error('Error updating team member designations:', error);
    throw error;
  }
}

async function addSampleProjects() {
  console.log('Adding sample projects...');
  
  try {
    // First check if we already have projects
    const existingProjects = await db.execute(sql`
      SELECT COUNT(*) FROM projects
    `);
    
    const projectCount = parseInt(existingProjects.rows[0].count);
    
    if (projectCount > 0) {
      console.log(`${projectCount} projects already exist, skipping creation`);
      return;
    }
    
    // Create sample projects
    const sampleProjects = [
      {
        name: 'Industrial Control System Upgrade',
        description: 'Modernization of legacy control systems for manufacturing facility',
        status: 'ACTIVE',
        start_date: '2025-03-01',
        end_date: '2025-09-30',
        created_by_id: 1
      },
      {
        name: 'SCADA Security Implementation',
        description: 'Implementing zero-trust security architecture for SCADA systems',
        status: 'ACTIVE',
        start_date: '2025-02-15',
        end_date: '2025-07-31',
        created_by_id: 1
      },
      {
        name: 'Remote Monitoring Platform',
        description: 'Cloud-based monitoring solution for distributed industrial assets',
        status: 'PLANNING',
        start_date: '2025-05-01',
        end_date: '2025-12-15',
        created_by_id: 1
      },
      {
        name: 'Manufacturing Data Analytics',
        description: 'Big data analytics implementation for production optimization',
        status: 'ACTIVE',
        start_date: '2025-01-10',
        end_date: '2025-06-30',
        created_by_id: 1
      }
    ];
    
    // Insert projects
    for (const project of sampleProjects) {
      await db.execute(sql`
        INSERT INTO projects (
          name, description, status, start_date, end_date, created_by_id, last_updated_by_id, created_at, updated_at
        ) VALUES (
          ${project.name},
          ${project.description},
          ${project.status},
          ${project.start_date},
          ${project.end_date},
          ${project.created_by_id},
          ${project.created_by_id}, -- Using the same ID for last_updated_by_id
          NOW(),
          NOW()
        )
      `);
    }
    
    // Get inserted projects
    const projects = await db.execute(sql`
      SELECT * FROM projects
    `);
    
    console.log('Sample projects created:');
    console.log(projects.rows);
    
    console.log('Sample projects added successfully');
  } catch (error) {
    console.error('Error adding sample projects:', error);
    throw error;
  }
}

async function addResourceSeedData() {
  try {
    await addTeamMemberDesignations();
    await addSampleProjects();
    
    console.log('Resource management seed data added successfully');
  } catch (error) {
    console.error('Error adding resource management seed data:', error);
    process.exit(1);
  }
}

// Run the script
addResourceSeedData();