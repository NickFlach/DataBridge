import { describe, it, expect, beforeAll } from 'vitest';
import { db } from '../db';
import { teamMembers, users, developmentPlans, fieldOperations } from '../../shared/schema';

describe('Data Integrity', () => {
  let allUsers: typeof users.$inferSelect[];
  let allTeamMembers: typeof teamMembers.$inferSelect[];
  let allPlans: typeof developmentPlans.$inferSelect[];
  let allFieldOps: typeof fieldOperations.$inferSelect[];

  beforeAll(async () => {
    // Load all necessary data for tests
    allUsers = await db.select().from(users);
    allTeamMembers = await db.select().from(teamMembers);
    allPlans = await db.select().from(developmentPlans);
    allFieldOps = await db.select().from(fieldOperations);
  });

  it('all team members should reference valid users', () => {
    // Create a set of valid user IDs for quick lookup
    const userIds = new Set(allUsers.map(u => u.id));
    
    // Check each team member references a valid user
    const invalidTeamMembers = allTeamMembers.filter(tm => !userIds.has(tm.userId));
    
    // Output problematic references for debugging if test fails
    if (invalidTeamMembers.length > 0) {
      console.error('Found team members with invalid user references:', invalidTeamMembers);
    }
    
    expect(invalidTeamMembers.length).toBe(0);
  });

  it('all development plans should reference valid team members', () => {
    // Create a set of valid team member IDs for quick lookup
    const teamMemberIds = new Set(allTeamMembers.map(tm => tm.id));
    
    // Check each development plan references a valid team member
    const invalidPlans = allPlans.filter(plan => !teamMemberIds.has(plan.teamMemberId));
    
    // Output problematic references for debugging if test fails
    if (invalidPlans.length > 0) {
      console.error('Found development plans with invalid team member references:', invalidPlans);
    }
    
    expect(invalidPlans.length).toBe(0);
  });

  it('should validate team member fields match expected types', () => {
    // Check that all team members have valid status values
    const validStatuses = ['active', 'offline', 'focused'];
    const invalidStatusMembers = allTeamMembers.filter(tm => !validStatuses.includes(tm.status));
    
    expect(invalidStatusMembers.length).toBe(0);
    
    // Check that clearance levels follow the pattern
    const validClearancePattern = /^LEVEL_[1-5]$/;
    const invalidClearanceMembers = allTeamMembers.filter(
      tm => tm.clearanceLevel && !validClearancePattern.test(tm.clearanceLevel)
    );
    
    expect(invalidClearanceMembers.length).toBe(0);
  });

  it('should validate development plan data constraints', () => {
    // Check completion percentages are within valid range (0-100)
    const invalidCompletionPlans = allPlans.filter(
      plan => plan.completionPercentage < 0 || plan.completionPercentage > 100
    );
    
    expect(invalidCompletionPlans.length).toBe(0);
    
    // Check that all plans have valid priority values
    const validPriorities = ['HIGH', 'MEDIUM', 'LOW'];
    const invalidPriorityPlans = allPlans.filter(plan => !validPriorities.includes(plan.priority));
    
    expect(invalidPriorityPlans.length).toBe(0);
    
    // Check that all plans have valid status values
    const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
    const invalidStatusPlans = allPlans.filter(plan => !validStatuses.includes(plan.status));
    
    expect(invalidStatusPlans.length).toBe(0);
  });

  it('all field operations should reference valid team members', () => {
    // Create a set of valid team member IDs for quick lookup
    const teamMemberIds = new Set(allTeamMembers.map(tm => tm.id));
    
    // Check each field operation references a valid team member
    const invalidOps = allFieldOps.filter(op => !teamMemberIds.has(op.assignedToId));
    
    // Output problematic references for debugging if test fails
    if (invalidOps.length > 0) {
      console.error('Found field operations with invalid team member references:', invalidOps);
    }
    
    expect(invalidOps.length).toBe(0);
  });

  it('should validate field operation data constraints', () => {
    // Check that start date is before end date for completed operations
    const invalidDateOps = allFieldOps.filter(op => 
      op.status === 'COMPLETED' && 
      new Date(op.startDate) > new Date(op.endDate)
    );
    
    expect(invalidDateOps.length).toBe(0);
    
    // Check that all operations have valid status values
    const validStatuses = ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'ABORTED'];
    const invalidStatusOps = allFieldOps.filter(op => !validStatuses.includes(op.status));
    
    expect(invalidStatusOps.length).toBe(0);
    
    // Check that all operations have valid priority values
    const validPriorities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
    const invalidPriorityOps = allFieldOps.filter(op => !validPriorities.includes(op.priority));
    
    expect(invalidPriorityOps.length).toBe(0);
    
    // Check that location data is provided when required
    const missingLocationOps = allFieldOps.filter(op => 
      (op.status === 'IN_PROGRESS' || op.status === 'COMPLETED') && 
      (!op.location || op.location.trim() === '')
    );
    
    expect(missingLocationOps.length).toBe(0);
  });
});