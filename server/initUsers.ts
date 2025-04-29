/**
 * Initialize system with custom users
 */

import { storage } from './storage';

type CustomUser = {
  accessCode: string;
  password: string;
  role: string;
  teamMember: {
    codeName: string;
    initials: string;
    color: string;
    clearanceLevel: string;
    specialization: string;
    fieldExperience: number;
    isProjectManager: boolean;
    isEngineer: boolean;
  };
};

// User configuration
const users: CustomUser[] = [
  {
    accessCode: '4323',
    password: 'flaukowski123',
    role: 'Administrator',
    teamMember: {
      codeName: 'FLAUKOWSKI',
      initials: 'FL',
      color: 'phosphor',
      clearanceLevel: 'LEVEL_5',
      specialization: 'Cryptography', 
      fieldExperience: 15,
      isProjectManager: true,
      isEngineer: true
    }
  }
];

export async function initializeUsers() {
  // Check if we already have users in the system
  const existingUsers = await storage.getAllUsers();
  console.log(`Found ${existingUsers.length} existing users in the system`);
  
  // Process each user in our configuration
  for (const userData of users) {
    try {
      // Check if user with this username already exists
      const existingUser = existingUsers.find(user => 
        user.username === userData.teamMember.codeName.toLowerCase()
      );
      
      let user;
      if (existingUser) {
        console.log(`User ${userData.teamMember.codeName} already exists with ID: ${existingUser.id}`);
        user = existingUser;
      } else {
        // Create user
        console.log(`Creating user with masked access code: ****`);
        // Create user with codename as username - needed due to database constraint
        // In UI, we'll only show and require the codename and PIN
        user = await storage.createUser({
          username: userData.teamMember.codeName.toLowerCase(),
          accessCode: userData.accessCode,
          password: userData.password,
          role: userData.role
        });
        console.log(`Created new user with ID: ${user.id}`);
      }
      
      // Check if team member already exists for this user
      const existingTeamMember = await storage.getTeamMemberByUserId(user.id);
      
      if (existingTeamMember) {
        console.log(`Team member already exists for user ID: ${user.id} with codename: ${existingTeamMember.codeName}`);
      } else {
        // Create team member
        console.log(`Creating team member with codename: ${userData.teamMember.codeName}`);
        const teamMember = await storage.createTeamMember({
          userId: user.id,
          codeName: userData.teamMember.codeName,
          role: userData.role,
          status: 'active',
          initials: userData.teamMember.initials,
          color: userData.teamMember.color,
          clearanceLevel: userData.teamMember.clearanceLevel,
          specialization: userData.teamMember.specialization,
          fieldExperience: userData.teamMember.fieldExperience,
          isProjectManager: userData.teamMember.isProjectManager,
          isEngineer: userData.teamMember.isEngineer,
          activeDeployment: false
        });
        
        console.log(`Created team member with ID: ${teamMember.id}`);
      }
    } catch (error) {
      console.error(`Error during user initialization (access code masked):`, error);
    }
  }
}

// Run the initialization if executed directly
// Note: This check is removed as we're only importing this file
// initializeUsers will be called from index.ts
