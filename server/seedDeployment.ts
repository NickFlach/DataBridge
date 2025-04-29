/**
 * Deployment Seeding Script
 * 
 * This script provides functions to seed the database with essential data
 * when the application is deployed. It differs from the development seeding
 * in that it runs on startup and only creates data if none exists.
 */

import { db } from './db';
import { storage } from './storage';
import { fieldOperations, teamMembers, developmentPlans } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Create sample field operations for the demo
async function createSampleFieldOperations(operatorId: number) {
  console.log('Creating sample field operations...');
  
  const locations = [
    'San Francisco, CA',
    'New York, NY',
    'Los Angeles, CA',
    'London, UK'
  ];
  
  const statuses = ['ACTIVE', 'COMPLETED', 'PENDING'];
  const securityLevels = ['LEVEL_2', 'LEVEL_3', 'LEVEL_4'];
  
  // Check if we already have operations
  const existingOps = await db.select().from(fieldOperations);
  if (existingOps.length > 0) {
    console.log(`Found ${existingOps.length} existing field operations, skipping creation`);
    return;
  }
  
  // Get team member ID
  const teamMember = await storage.getTeamMemberByUserId(operatorId);
  if (!teamMember) {
    console.log(`No team member found for user ID ${operatorId}, skipping field operations`);
    return;
  }
  
  // Insert sample operations
  const now = new Date();
  for (let i = 0; i < 3; i++) {
    const location = locations[i % locations.length];
    const status = statuses[i % statuses.length];
    const securityLevel = securityLevels[i % securityLevels.length];
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    
    await storage.createFieldOperation({
      codeName: `MISSION-${i + 100}`,
      teamMemberId: teamMember.id,
      description: `Operation ${i + 1} - Secure facility inspection`,
      location,
      status,
      securityLevel,
      startDate: date
    });
  }
  
  console.log('Sample field operations created successfully');
}

// Create sample objectives for the demo
async function createSampleObjectives(userId: number) {
  console.log('Creating sample objectives...');
  
  // Check if we already have objectives
  const existingObjectives = await storage.getObjectives();
  if (existingObjectives.length > 0) {
    console.log(`Found ${existingObjectives.length} existing objectives, skipping creation`);
    return;
  }
  
  // Create sample objectives
  await storage.createObjective({
    description: 'Monitor pipeline system performance',
    progress: 75,
    priority: 'HIGH',
    assignedToId: userId
  });
  
  await storage.createObjective({
    description: 'Analyze production data anomalies',
    progress: 30,
    priority: 'MEDIUM',
    assignedToId: userId
  });
  
  await storage.createObjective({
    description: 'Review security protocols',
    progress: 10,
    priority: 'HIGH',
    assignedToId: userId
  });
  
  console.log('Sample objectives created successfully');
}

// Create a ZK group and ritual for the demo
async function createZkEntities(userId: number) {
  console.log('Creating ZK entities...');
  
  // We're skipping ZK entities for now for deployment seeding
  // This will be implemented more cleanly in future updates
  console.log('Skipping ZK entity creation for deployment seeding');
  return null;
}

// Create sample development plans for the demo
async function createSampleDevelopmentPlans(teamMemberId: number) {
  console.log('Creating sample development plans...');
  
  // Check if we already have plans
  const existingPlans = await db.select().from(developmentPlans).where(eq(developmentPlans.teamMemberId, teamMemberId));
  if (existingPlans.length > 0) {
    console.log(`Found ${existingPlans.length} existing development plans, skipping creation`);
    return;
  }
  
  // Create date ranges
  const now = new Date();
  const threeMonthsLater = new Date();
  threeMonthsLater.setMonth(now.getMonth() + 3);
  
  // Create a sample development plan
  await storage.createDevelopmentPlan({
    teamMemberId,
    title: 'Advanced Cryptographic Methods',
    description: 'Training in quantum-resistant cryptographic algorithms',
    skillCategory: 'SECURITY',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    completionPercentage: 45,
    startDate: now,
    targetDate: threeMonthsLater
  });
  
  console.log('Sample development plan created successfully');
}

// Main function to seed the deployment database
export async function seedDeploymentData() {
  try {
    console.log('Checking if deployment seeding is needed...');
    
    // Get our primary user after initialization using access code
    // Using the PIN code from environment or default
    const VALID_PIN = process.env.VALID_PIN || '4323';
    console.log(`Looking for primary user with access code: ${VALID_PIN}`);
    let user = await storage.getUserByAccessCode(VALID_PIN);
    
    if (user) {
      console.log(`Found primary user with access code: ${VALID_PIN}`);
    } else {
      console.log('Primary user not found with access code, checking by codename as fallback...');
      
      // As a fallback, try to find by codename
      const teamMember = await storage.getTeamMemberByCodeName('FLAUKOWSKI');
      if (teamMember) {
        user = await storage.getUser(teamMember.userId);
        if (user) {
          console.log('Found primary user through team member codename');
        }
      }
    }
    
    if (!user) {
      console.log('Primary user not found by any method, skipping deployment seeding');
      return;
    }
    
    console.log('Found primary user for seeding with ID:', user.id);
    
    // Get the team member record
    const teamMember = await storage.getTeamMemberByUserId(user.id);
    
    if (!teamMember) {
      console.log('Team member record not found for user, skipping deployment seeding');
      return;
    }
    
    console.log('Found team member with ID:', teamMember.id);
    
    // Create sample data for the deployment
    await createSampleObjectives(user.id);
    await createSampleDevelopmentPlans(teamMember.id);
    await createSampleFieldOperations(user.id);
    await createZkEntities(user.id);
    
    console.log('Deployment seeding completed successfully');
  } catch (error) {
    console.error('Error during deployment seeding:', error);
  }
}
