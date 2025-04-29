/**
 * Deployment Seeding Script
 * 
 * This script provides functions to seed the database with essential data
 * when the application is deployed. It differs from the development seeding
 * in that it runs on startup and only creates data if none exists.
 */

import { db } from './db';
import { storage } from './storage';
import { fieldOperations, teamMembers } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Create sample field operations for the demo
async function createSampleFieldOperations(operatorId: number) {
  console.log('Creating sample field operations...');
  
  const locations = [
    { lat: 37.7749, lng: -122.4194 },  // San Francisco
    { lat: 40.7128, lng: -74.0060 },   // New York
    { lat: 34.0522, lng: -118.2437 },  // Los Angeles
    { lat: 51.5074, lng: -0.1278 }     // London
  ];
  
  const statuses = ['ACTIVE', 'COMPLETED', 'PENDING'];
  const riskLevels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  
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
    const riskLevel = riskLevels[i % riskLevels.length];
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    
    await storage.createFieldOperation({
      teamMemberId: teamMember.id,
      description: `Operation ${i + 1} - Secure facility inspection`,
      status,
      locationLat: location.lat,
      locationLng: location.lng,
      riskLevel,
      startDate: date
    });
  }
  
  console.log('Sample field operations created successfully');
}

// Create sample objectives for the demo
async function createSampleObjectives(userId: number) {
  console.log('Creating sample objectives...');
  
  // Check if we already have objectives
  const existingObjectives = await storage.getAllObjectives();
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
  
  // Check if the user already has an identity
  const existingIdentities = await storage.getZkIdentitiesByUserId(userId);
  if (existingIdentities.length > 0) {
    console.log(`User already has ${existingIdentities.length} ZK identities, skipping creation`);
    return existingIdentities[0];
  }
  
  // Create a ZK identity for the user
  const identity = await storage.createZkIdentity({
    userId: userId,
    identityCommitment: `commitment_${userId}_${Date.now()}`
  });
  
  console.log(`Created ZK identity with ID: ${identity.id}`);
  
  // Check if we have a group
  const existingGroups = await storage.getAllZkGroups();
  let group;
  
  if (existingGroups.length > 0) {
    group = existingGroups[0];
    console.log(`Using existing ZK group: ${group.name}`);
  } else {
    // Create a ZK group
    group = await storage.createZkGroup({
      name: 'Test Group Alpha',
      description: 'A test group for demonstration',
      depth: 20,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    console.log(`Created ZK group with ID: ${group.id}`);
  }
  
  // Add the identity to the group if not already a member
  const existingMembership = await storage.getZkGroupMembership(group.id, identity.id);
  if (!existingMembership) {
    const membership = await storage.createZkGroupMembership({
      groupId: group.id,
      identityId: identity.id,
      index: 0,
      createdAt: new Date().toISOString()
    });
    console.log(`Added identity to group with membership ID: ${membership.id}`);
  }
  
  // Check if we have a ritual
  const existingRituals = await storage.getZkRitualsByGroupId(group.id);
  if (existingRituals.length === 0) {
    // Create an engagement ritual
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(now.getDate() - 7); // Start a week ago
    
    const ritual = await storage.createZkRitual({
      name: `Daily Check-in ${Date.now()}`,
      description: 'Regular check-in protocol for field agents',
      groupId: group.id,
      startDate: startDate.toISOString(),
      intervalHours: 24,
      verificationThreshold: 1,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      privacyLevel: 'medium',
      requireLocation: true,
      requireTime: true,
      challenge: 'Verify your presence'
    });
    
    console.log(`Created ritual with ID: ${ritual.id}`);
  } else {
    console.log(`Found ${existingRituals.length} existing rituals, skipping creation`);
  }
  
  return identity;
}

// Create sample development plans for the demo
async function createSampleDevelopmentPlans(teamMemberId: number) {
  console.log('Creating sample development plans...');
  
  // Check if we already have plans
  const existingPlans = await storage.getDevelopmentPlansByTeamMemberId(teamMemberId);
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
    startDate: now.toISOString(),
    targetDate: threeMonthsLater.toISOString()
  });
  
  console.log('Sample development plan created successfully');
}

// Main function to seed the deployment database
export async function seedDeploymentData() {
  try {
    console.log('Checking if deployment seeding is needed...');
    
    // Get our primary user after initialization
    const user = await storage.getUserByUsername('flaukowski');
    
    if (!user) {
      console.log('Primary user not found, skipping deployment seeding');
      return;
    }
    
    console.log('Found primary user with ID:', user.id);
    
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
