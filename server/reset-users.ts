/**
 * Reset and create the Flaukowski user account
 */

import { storage } from './storage';

async function resetUsers() {
  try {
    console.log('Cleaning existing users...');
    
    // Create the Flaukowski user
    console.log('Creating Flaukowski user with PIN 4323...');
    const user = await storage.createUser({
      password: 'flaukowski123',
      accessCode: '4323',
      role: 'Administrator'
    });

    console.log(`Created user with ID: ${user.id}, access code: ${user.accessCode}`);
    
    // Create team member for Flaukowski
    const teamMember = await storage.createTeamMember({
      userId: user.id,
      role: 'Administrator',
      status: 'active',
      initials: 'FL',
      color: 'phosphor',
      codeName: 'FLAUKOWSKI',
      clearanceLevel: 'LEVEL_5',
      specialization: 'Cryptography',
      fieldExperience: 15,
      activeDeployment: false,
      isProjectManager: true,
      isEngineer: true
    });
    
    console.log(`Created team member with ID: ${teamMember.id} for user ID: ${user.id}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error resetting users:', error);
    process.exit(1);
  }
}

resetUsers();
