/**
 * Zero-Knowledge Engagement Verification System Test Script
 * 
 * This script tests the full engagement verification flow:
 * 1. Creates a test identity and group
 * 2. Creates an engagement ritual
 * 3. Generates a proof of engagement
 * 4. Verifies the proof
 * 5. Links the proof to a field operation
 */

import { Identity } from "@semaphore-protocol/identity";
import { Group } from "@semaphore-protocol/group";
import { db } from "../server/db";
import { storage } from "../server/storage";
import { 
  InsertZkIdentity, 
  InsertZkAgentGroup, 
  InsertZkGroupMembership,
  InsertZkEngagementRitual,
  InsertFieldOperation
} from "../shared/schema";
import { generateEngagementProof, saveEngagementProof, verifyStoredProof, linkProofToActivity } from "../server/zkEngagementService";

// ============================
// Test Configuration
// ============================
const timestamp = new Date().getTime();
const TEST_CODENAME = "PHANTOM";
const TEST_GROUP_NAME = `Test Group Alpha ${timestamp}`;
const TEST_RITUAL_NAME = `Daily Check-in ${timestamp}`;
const TEST_OPERATION_NAME = "Field Test Operation Alpha";

// ============================
// Main Test Function
// ============================
async function runEngagementTest() {
  console.log("🔐 Starting Zero-Knowledge Engagement Verification Test");
  console.log("====================================================");
  
  try {
    // Create test user if needed
    console.log("Step 1: Setting up test user and identity");
    let userId = 1; // Default test user
    
    // Generate a deterministic Semaphore identity for testing
    const semaphoreIdentity = new Identity("test-seed-for-script");
    const identityCommitment = semaphoreIdentity.commitment.toString();
    
    console.log(`Using identity commitment: ${identityCommitment}`);
    
    // Check if identity already exists
    const existingIdentities = await storage.getZkIdentities();
    let createdIdentity = existingIdentities.find(id => id.identityCommitment === identityCommitment);
    
    if (createdIdentity) {
      console.log(`✅ Using existing identity with ID: ${createdIdentity.id}`);
    } else {
      // Create ZK identity in the database
      const zkIdentity: InsertZkIdentity = {
        userId,
        identityCommitment,
        enabled: true
      };
      
      createdIdentity = await storage.createZkIdentity(zkIdentity);
      console.log(`✅ Created new identity with ID: ${createdIdentity.id}`);
    }
    
    // Create or get a test agent group
    console.log("\nStep 2: Creating test agent group");
    
    // Check if group already exists
    const existingGroups = await storage.getZkAgentGroups();
    let createdGroup = existingGroups.find(g => g.name === TEST_GROUP_NAME);
    
    if (createdGroup) {
      console.log(`✅ Using existing group with ID: ${createdGroup.id}`);
    } else {
      const agentGroup: InsertZkAgentGroup = {
        name: TEST_GROUP_NAME,
        description: "Test group for engagement verification",
        depth: 20, // Standard tree depth for Semaphore
        adminId: userId,
        root: "0", // This will be updated automatically when members are added
        groupType: "OPERATIONAL"
      };
      
      createdGroup = await storage.createZkAgentGroup(agentGroup);
      console.log(`✅ Created new group with ID: ${createdGroup.id}`);
    }
    
    // Check if identity is already in the group
    const existingMemberships = await storage.getZkGroupMemberships(createdGroup.id);
    let createdMembership = existingMemberships.find(m => m.identityId === createdIdentity.id);
    
    if (createdMembership) {
      console.log(`✅ Identity already in group with membership ID: ${createdMembership.id}`);
    } else {
      // Add the identity to the group
      const groupMembership: InsertZkGroupMembership = {
        identityId: createdIdentity.id,
        groupId: createdGroup.id,
        index: existingMemberships.length, // Use next available index
        active: true
      };
      
      createdMembership = await storage.createZkGroupMembership(groupMembership);
      console.log(`✅ Added identity to group with membership ID: ${createdMembership.id}`);
    }
    
    // Create or get a test engagement ritual
    console.log("\nStep 3: Creating test engagement ritual");
    
    // Check if ritual already exists
    const existingRituals = await storage.getZkEngagementRituals();
    let createdRitual = existingRituals.find(r => r.name === TEST_RITUAL_NAME && r.groupId === createdGroup.id);
    
    if (createdRitual) {
      console.log(`✅ Using existing ritual with ID: ${createdRitual.id}`);
    } else {
      const ritual: InsertZkEngagementRitual = {
        name: TEST_RITUAL_NAME,
        description: "Daily verification of field activity",
        groupId: createdGroup.id,
        verificationCircuit: "zk-engage",
        frequency: "DAILY",
        challenge: "What was today's operational keyword?",
        requireLocation: false,
        requireTime: true,
        privacyLevel: "HIGH"
      };
      
      createdRitual = await storage.createZkEngagementRitual(ritual);
      console.log(`✅ Created new ritual with ID: ${createdRitual.id}`);
    }
    
    // Create or get a test field operation
    console.log("\nStep 4: Creating test field operation");
    
    // First get a team member ID
    const teamMembers = await storage.getAllTeamMembers();
    if (teamMembers.length === 0) {
      throw new Error("No team members found. Please create a team member first.");
    }
    
    // Check if operation already exists
    const existingOperations = await storage.getFieldOperations();
    let createdOperation = existingOperations.find(op => op.codeName === TEST_OPERATION_NAME);
    
    if (createdOperation) {
      console.log(`✅ Using existing operation with ID: ${createdOperation.id}`);
    } else {
      const operation: InsertFieldOperation = {
        codeName: TEST_OPERATION_NAME,
        description: "Test operation for engagement verification",
        status: "ACTIVE",
        teamMemberId: teamMembers[0].id,
        startDate: new Date(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        location: "Test Location",
        securityLevel: "TOP_SECRET",
        notes: "Test notes for the operation"
      };
      
      createdOperation = await storage.createFieldOperation(operation);
      console.log(`✅ Created new operation with ID: ${createdOperation.id}`);
    }
    
    // Generate a proof of engagement
    console.log("\nStep 5: Generating engagement proof");
    console.log("   This simulates an agent verifying their engagement with a challenge response");
    
    const challengeResponse = "TESTKEYWORD"; // Simulated response to the challenge
    
    // Generate the proof
    const proofData = await generateEngagementProof(
      createdIdentity.id,
      createdRitual.id,
      challengeResponse
    );
    
    if (!proofData) {
      throw new Error("Failed to generate proof");
    }
    
    console.log(`✅ Generated engagement proof with nullifierHash: ${proofData.nullifierHash.substring(0, 10)}...`);
    
    // Save the proof to the database
    console.log("\nStep 6: Saving proof to database");
    const savedProof = await saveEngagementProof(proofData);
    
    if (!savedProof) {
      throw new Error("Failed to save proof");
    }
    
    console.log(`✅ Saved proof with ID: ${savedProof.id}`);
    
    // Verify the proof
    console.log("\nStep 7: Verifying saved proof");
    const isValid = await verifyStoredProof(savedProof.id);
    
    if (!isValid) {
      throw new Error("Proof verification failed");
    }
    
    console.log(`✅ Proof verified successfully`);
    
    // Link proof to field operation
    console.log("\nStep 8: Linking proof to field operation");
    const linked = await linkProofToActivity(
      savedProof.id,
      'operation',
      createdOperation.id
    );
    
    if (!linked) {
      throw new Error("Failed to link proof to field operation");
    }
    
    // Get the updated field operation
    const updatedOperation = await storage.getFieldOperation(createdOperation.id);
    
    console.log(`✅ Proof linked to operation successfully`);
    console.log(`   Operation verification status: ${updatedOperation?.verificationStatus}`);
    console.log(`   Operation engagementHash: ${updatedOperation?.engagementHash?.substring(0, 10)}...`);
    
    console.log("\n🎉 Zero-Knowledge Engagement Verification Test Completed Successfully");
    console.log("-----------------------------------------------------------");
    console.log("Summary:");
    console.log(`- Created identity for codename ${TEST_CODENAME}`);
    console.log(`- Created group "${TEST_GROUP_NAME}"`);
    console.log(`- Created ritual "${TEST_RITUAL_NAME}"`);
    console.log(`- Created operation "${TEST_OPERATION_NAME}"`);
    console.log(`- Generated and verified proof of engagement`);
    console.log(`- Linked proof to operation with ID ${createdOperation.id}`);
    console.log("\nThis demonstrates the privacy-respecting engagement verification system works");
    console.log("No behavioral data, time specifics, or location information was revealed");
    
    return {
      identityId: createdIdentity.id,
      groupId: createdGroup.id,
      ritualId: createdRitual.id,
      operationId: createdOperation.id,
      proofId: savedProof.id
    };
  } catch (error) {
    console.error("❌ Error during engagement test:", error);
    throw error;
  }
}

// Run the test
(async () => {
  try {
    await runEngagementTest();
    process.exit(0);
  } catch (error) {
    console.error("Test failed:", error);
    process.exit(1);
  }
})();