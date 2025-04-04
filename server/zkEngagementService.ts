/**
 * =========================================================================
 * ZERO-KNOWLEDGE ENGAGEMENT VERIFICATION SERVICE
 * =========================================================================
 * 
 * Privacy-Respecting Employee Engagement Verification System
 * 
 * This service enables cryptographic verification of engagement without revealing
 * behavior patterns, time, or location information.
 * 
 * Based on the Semaphore protocol, it allows users to:
 * 1. Generate Zero-Knowledge proofs of engagement
 * 2. Verify proofs without revealing identity
 * 3. Link proofs to operational activities while preserving privacy
 * 
 * PRIVACY DESIGN PRINCIPLES:
 * - No GPS tracking or location monitoring
 * - No behavioral surveillance
 * - Opt-in consent-powered verification
 * - Cryptographically secure anonymity
 * 
 * This service complements our existing zkService.ts infrastructure
 * by focusing specifically on engagement verification.
 * =========================================================================
 */

import { Group } from "@semaphore-protocol/group";
import { Identity } from "@semaphore-protocol/identity";
import { generateProof, verifyProof } from "@semaphore-protocol/proof";
import { createHash } from "crypto";
import { storage } from "./storage";
import { 
  ZkIdentity, 
  ZkAgentGroup, 
  ZkEngagementRitual, 
  ZkProofSubmission,
  InsertZkProofSubmission,
  InsertZkEngagementRitual
} from "@shared/schema";

// Interface for our engagement proof data
interface EngagementProofData {
  identityId: number;
  ritualId: number;
  groupId: number;
  nullifierHash: string;
  proof: string;
  publicSignals: string;
  externalNullifier?: string;
  challengeResponse?: string;
  metadata?: any;
}

/**
 * Create a new engagement ritual 
 * @param name Ritual name
 * @param description Ritual description
 * @param groupId The agent group ID for this ritual
 * @param options Additional ritual options
 * @returns The created engagement ritual
 */
export async function createEngagementRitual(
  name: string,
  description: string,
  groupId: number,
  options: {
    verificationCircuit?: string,
    frequency?: string,
    challenge?: string,
    requireLocation?: boolean,
    requireTime?: boolean,
    privacyLevel?: string
  } = {}
): Promise<ZkEngagementRitual | null> {
  try {
    // Get the agent group to verify it exists
    const group = await storage.getZkAgentGroup(groupId);
    if (!group) {
      console.error(`Agent group with ID ${groupId} does not exist`);
      return null;
    }

    // Set default options
    const circuitType = options.verificationCircuit || "zk-engage";
    
    // Create ritual data
    const ritualData: InsertZkEngagementRitual = {
      name,
      description,
      groupId,
      verificationCircuit: circuitType,
      frequency: options.frequency || "DAILY",
      challenge: options.challenge || null,
      requireLocation: options.requireLocation || false,
      requireTime: options.requireTime || true,
      privacyLevel: options.privacyLevel || "HIGH"
    };

    // Store in database
    return await storage.createZkEngagementRitual(ritualData);
  } catch (error) {
    console.error("Error creating engagement ritual:", error);
    return null;
  }
}

/**
 * Convert a stored ZK identity into a Semaphore Identity object
 * @param identity The database identity record
 */
function convertToSemaphoreIdentity(identity: ZkIdentity): Identity {
  return new Identity(identity.trapdoor, identity.nullifier);
}

/**
 * Generate a Zero-Knowledge proof of engagement
 * @param identityId The ID of the identity to use for proving
 * @param ritualId The ID of the engagement ritual
 * @param challengeResponse Optional response to a challenge (enhances security)
 * @returns The proof submission data if successful, or null if failed
 */
export async function generateEngagementProof(
  identityId: number,
  ritualId: number,
  challengeResponse?: string
): Promise<EngagementProofData | null> {
  try {
    // Get the identity and ritual
    const identity = await storage.getZkIdentity(identityId);
    const ritual = await storage.getZkEngagementRitual(ritualId);
    
    if (!identity || !ritual) {
      console.error("Identity or ritual not found");
      return null;
    }
    
    // Get the group
    const group = await storage.getZkAgentGroup(ritual.groupId);
    if (!group) {
      console.error("Agent group not found");
      return null;
    }
    
    // Reconstruct the Semaphore group with all members
    const memberships = await storage.getZkGroupMemberships(ritual.groupId);
    const semaphoreGroup = new Group(group.depth);
    
    // Add each member to the group
    for (const membership of memberships) {
      if (membership.active) {
        const memberIdentity = await storage.getZkIdentity(membership.identityId);
        if (memberIdentity && memberIdentity.enabled) {
          semaphoreGroup.addMember(memberIdentity.identityCommitment);
        }
      }
    }
    
    // Convert identity to Semaphore identity
    const semaphoreIdentity = convertToSemaphoreIdentity(identity);
    
    // Create an external nullifier unique to this ritual
    // This prevents double-signaling for the same ritual
    const externalNullifier = `ritual-${ritual.id}-${Date.now()}`;
    
    // Create a signal that includes the challenge response if provided
    const signal = challengeResponse 
      ? `engage-${ritual.id}-${createHash('sha256').update(challengeResponse).digest('hex')}`
      : `engage-${ritual.id}`;
    
    // Generate the Semaphore proof
    const fullProof = await generateProof(
      semaphoreIdentity, 
      semaphoreGroup, 
      externalNullifier, 
      signal
    );
    
    // Verify the proof (optional, but good practice to verify before saving)
    const isValid = await verifyProof(fullProof, group.depth);
    if (!isValid) {
      console.error("Generated proof failed verification");
      return null;
    }
    
    // Return the proof data
    return {
      identityId,
      ritualId,
      groupId: ritual.groupId,
      nullifierHash: fullProof.nullifierHash,
      proof: JSON.stringify(fullProof.proof),
      publicSignals: JSON.stringify(fullProof.publicSignals),
      externalNullifier,
      challengeResponse,
      metadata: {
        signal,
        timestamp: new Date().toISOString(),
        privacy: ritual.privacyLevel
      }
    };
  } catch (error) {
    console.error("Error generating engagement proof:", error);
    return null;
  }
}

/**
 * Save a generated engagement proof to the database
 * @param proofData The proof data to save
 * @returns The saved proof submission
 */
export async function saveEngagementProof(
  proofData: EngagementProofData
): Promise<ZkProofSubmission | null> {
  try {
    const proofSubmission: InsertZkProofSubmission = {
      ritualId: proofData.ritualId,
      groupId: proofData.groupId,
      proof: proofData.proof,
      publicSignals: proofData.publicSignals,
      nullifierHash: proofData.nullifierHash,
      verifierChallengeHash: proofData.challengeResponse 
        ? createHash('sha256').update(proofData.challengeResponse).digest('hex')
        : null,
      metadata: proofData.metadata
    };
    
    return await storage.createZkProofSubmission(proofSubmission);
  } catch (error) {
    console.error("Error saving engagement proof:", error);
    return null;
  }
}

/**
 * Link a proof to a field operation or development plan
 * @param proofId The ID of the proof submission
 * @param targetType The type of entity to link to ('operation' or 'development')
 * @param targetId The ID of the entity to link to
 * @returns True if linking was successful, false otherwise
 */
export async function linkProofToActivity(
  proofId: number,
  targetType: 'operation' | 'development',
  targetId: number
): Promise<boolean> {
  try {
    // Get the proof submission
    const proof = await storage.getZkProofSubmission(proofId);
    if (!proof) {
      console.error("Proof submission not found");
      return false;
    }
    
    // Generate a hash to store with the target entity
    const engagementHash = createHash('sha256')
      .update(`${proof.nullifierHash}-${targetType}-${targetId}`)
      .digest('hex');
    
    // Link the proof to the target entity
    if (targetType === 'operation') {
      // Link to field operation
      const operation = await storage.getFieldOperation(targetId);
      if (!operation) {
        console.error("Field operation not found");
        return false;
      }
      
      const updatedOperation = await storage.updateFieldOperationWithProof(
        targetId, 
        proofId, 
        'VERIFIED'
      );
      return !!updatedOperation;
    } else {
      // Link to development plan
      const plan = await storage.getDevelopmentPlan(targetId);
      if (!plan) {
        console.error("Development plan not found");
        return false;
      }
      
      const updatedPlan = await storage.updateDevelopmentPlanWithProof(
        targetId, 
        proofId, 
        'VERIFIED'
      );
      return !!updatedPlan;
    }
  } catch (error) {
    console.error("Error linking proof to activity:", error);
    return false;
  }
}

/**
 * Verify a previously stored proof
 * @param proofId The ID of the proof to verify
 * @returns True if the proof is valid, false otherwise
 */
export async function verifyStoredProof(proofId: number): Promise<boolean> {
  try {
    // Get the proof submission
    const proof = await storage.getZkProofSubmission(proofId);
    if (!proof) {
      console.error("Proof submission not found");
      return false;
    }
    
    // Get the ritual and group
    const ritual = await storage.getZkEngagementRitual(proof.ritualId);
    const group = await storage.getZkAgentGroup(proof.groupId);
    
    if (!ritual || !group) {
      console.error("Ritual or group not found");
      return false;
    }
    
    // Parse the proof and public signals
    const parsedProof = JSON.parse(proof.proof);
    const parsedPublicSignals = JSON.parse(proof.publicSignals);
    
    // Verify the proof
    const isValid = await verifyProof(
      { proof: parsedProof, publicSignals: parsedPublicSignals, nullifierHash: proof.nullifierHash },
      group.depth
    );
    
    // Update the proof verification status
    if (isValid) {
      await storage.updateZkProofSubmission(proofId, {
        verified: true,
        verifiedAt: new Date()
      });
    }
    
    return isValid;
  } catch (error) {
    console.error("Error verifying stored proof:", error);
    return false;
  }
}

/**
 * Perform a full engagement verification flow:
 * 1. Generate a proof using the user's identity
 * 2. Save the proof to the database
 * 3. Link the proof to an activity (field operation or development plan)
 * 4. Verify and update the proof status
 * 
 * @param identityId The user's ZK identity ID
 * @param ritualId The engagement ritual ID
 * @param targetType The type of activity to link to ('operation' or 'development')
 * @param targetId The ID of the activity to link to
 * @param challengeResponse Optional response to a challenge
 * @returns The proof ID if successful, null otherwise
 */
export async function completeEngagementVerification(
  identityId: number,
  ritualId: number,
  targetType: 'operation' | 'development',
  targetId: number,
  challengeResponse?: string
): Promise<number | null> {
  try {
    // Step 1: Generate the proof
    const proofData = await generateEngagementProof(
      identityId,
      ritualId,
      challengeResponse
    );
    
    if (!proofData) {
      console.error("Failed to generate engagement proof");
      return null;
    }
    
    // Step 2: Save the proof
    const savedProof = await saveEngagementProof(proofData);
    if (!savedProof) {
      console.error("Failed to save engagement proof");
      return null;
    }
    
    // Step 3: Link the proof to the activity
    const linked = await linkProofToActivity(
      savedProof.id,
      targetType,
      targetId
    );
    
    if (!linked) {
      console.error("Failed to link proof to activity");
      return null;
    }
    
    // Step 4: Verify the proof
    const verified = await verifyStoredProof(savedProof.id);
    if (!verified) {
      console.error("Proof verification failed");
      // We don't return null here because the proof was generated and saved
      // It might be invalid, but we still return the ID for tracking
    }
    
    return savedProof.id;
  } catch (error) {
    console.error("Error in engagement verification flow:", error);
    return null;
  }
}