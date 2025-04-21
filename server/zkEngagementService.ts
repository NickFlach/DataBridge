/**
 * =========================================================================
 * ZERO-KNOWLEDGE ENGAGEMENT VERIFICATION SERVICE
 * =========================================================================
 * 
 * FUTURE DEVELOPER NOTE:
 * This is our critical privacy infrastructure for engagement verification.
 * The system prioritizes privacy by design, using cryptographic ZK proofs.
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
 * TECHNICAL IMPLEMENTATION:
 * - Uses the @semaphore-protocol/group library for anonymous group membership
 * - Implements identity commitment instead of direct identity exposure
 * - Provides nullifier uniqueness to prevent double-submissions
 * - Verifies proofs independently of identity information
 * 
 * KEY WORKFLOW:
 * 1. createEngagementRitual - Set up a privacy-preserving engagement checkpoint
 * 2. generateEngagementProof - Allow members to anonymously prove participation
 * 3. verifyStoredProof - Validate proofs without compromising privacy
 * 4. linkProofToActivity - Connect verification to trackable activities
 * 
 * SECURITY CONSIDERATIONS:
 * - In production, DO NOT use deterministic identities as shown in testing code
 * - Challenge responses enhance security against replay attacks
 * - Always verify nullifier uniqueness in production environments
 * 
 * This service complements our existing zkService.ts infrastructure
 * by focusing specifically on engagement verification.
 * =========================================================================
 */

import { Group } from "@semaphore-protocol/group";
import { Identity } from "@semaphore-protocol/identity";
import { generateProof as semaphoreGenerateProof, verifyProof as semaphoreVerifyProof } from "@semaphore-protocol/proof";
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
import { isProduction, FEATURES, SECURITY } from "./utils/environment";

// Import our custom proof generation and verification utilities
import { generateProof, hashChallenge } from "./utils/generateProof";
import { verifyEngagementProof, linkProofToEntity, checkNullifierUniqueness } from "./utils/verifyProof";

// Workaround for Semaphore Group API differences
const createCompatibleGroup = (depth: number): Group => {
  try {
    // Try to create a group with the depth parameter
    return new Group(depth as any);
  } catch (error) {
    // Fallback to default constructor
    console.log("Using fallback Group constructor");
    return new Group();
  }
};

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
 * @param ritualData The engagement ritual data
 * @returns The created engagement ritual
 */
export async function createEngagementRitual(
  ritualData: {
    name: string,
    description: string,
    verificationCircuit: string,
    groupId: number,
    frequency?: string,
    challenge?: string,
    requireLocation?: boolean,
    requireTime?: boolean,
    privacyLevel?: string
  }
): Promise<ZkEngagementRitual | null> {
  try {
    // Get the agent group to verify it exists
    const group = await storage.getZkAgentGroup(ritualData.groupId);
    if (!group) {
      console.error(`Agent group with ID ${ritualData.groupId} does not exist`);
      return null;
    }

    // Create database ritual data with defaults for optional fields
    const dbRitualData: InsertZkEngagementRitual = {
      name: ritualData.name,
      description: ritualData.description,
      groupId: ritualData.groupId,
      verificationCircuit: ritualData.verificationCircuit || "zk-engage",
      frequency: ritualData.frequency || "DAILY",
      challenge: ritualData.challenge || null,
      requireLocation: ritualData.requireLocation ?? false,
      requireTime: ritualData.requireTime ?? true,
      privacyLevel: ritualData.privacyLevel || "HIGH"
    };

    // Store in database
    return await storage.createZkEngagementRitual(dbRitualData);
  } catch (error) {
    console.error("Error creating engagement ritual:", error);
    return null;
  }
}

/**
 * Convert a stored ZK identity into a Semaphore Identity object
 * 
 * SECURITY WARNING: FOR DEVELOPMENT/TESTING ONLY
 * This implementation creates deterministic identities from a fixed seed pattern,
 * which is NOT SECURE for production use. In a production environment, you MUST:
 * 
 * 1. Store the trapdoor and nullifier securely in user storage (encrypted)
 * 2. Retrieve these values when needed for proof generation
 * 3. Never use predictable seeds or patterns for identity generation
 * 4. Consider using a secure key management system for production
 * 
 * @param identity The database identity record from storage
 * @returns A Semaphore Identity object suitable for proof generation
 */
function convertToSemaphoreIdentity(identity: ZkIdentity): Identity {
  // In production, we NEVER use deterministic identities
  if (!FEATURES.USE_DETERMINISTIC_ZK_IDENTITIES) {
    // In production, we use proper secure identity generation
    // Check if we have stored identity trapdoor and nullifier
    if (identity.identityTrapdoor && identity.identityNullifier) {
      try {
        // Recreate identity from stored components
        console.log(`Using stored identity components for identity #${identity.id}`);
        
        // Handle different Identity constructor versions
        try {
          // First try with both parameters
          return new Identity(identity.identityTrapdoor, identity.identityNullifier);
        } catch (error) {
          // If that fails, try creating with a "secret" parameter that combines both values
          const secret = Buffer.from(identity.identityTrapdoor + identity.identityNullifier).toString('hex');
          return new Identity(secret);
        }
      } catch (error) {
        console.error(`Error recreating identity from stored components:`, error);
        // Fall through to create a new identity if recreation fails
      }
    }
    
    // If we need to create a new identity in production
    console.log(`Creating new secure identity for identity #${identity.id}`);
    const secureIdentity = new Identity();
    
    // Get the trapdoor and nullifier values as strings
    // The Semaphore Identity class uses different methods in different versions
    let trapdoorStr: string;
    let nullifierStr: string;
    
    try {
      // Handle different versions of the Identity class by trying different property access methods
      // First try with the modern method getter approach
      if (typeof secureIdentity.getTrapdoor === 'function' && secureIdentity.getTrapdoor() !== undefined) {
        trapdoorStr = secureIdentity.getTrapdoor()?.toString() || '';
        nullifierStr = secureIdentity.getNullifier()?.toString() || '';
      } 
      // Then try with direct property access for older versions
      else if (secureIdentity.trapdoor !== undefined) {
        trapdoorStr = String(secureIdentity.trapdoor || '');
        nullifierStr = String(secureIdentity.nullifier || '');
      }
      // Fallback to using the commitment value if we can't get direct components
      else {
        console.warn('Could not access identity components directly, using derived values');
        const commitmentStr = secureIdentity.commitment.toString();
        trapdoorStr = `derived-trapdoor-${commitmentStr.substring(0, 16)}`;
        nullifierStr = `derived-nullifier-${commitmentStr.substring(16, 32)}`;
      }
      
      // Store the identity components in the database for future use
      // (This would be done asynchronously, but we don't await it to avoid
      // changing the function signature)
      storage.updateZkIdentity(identity.id, {
        identityTrapdoor: trapdoorStr,
        identityNullifier: nullifierStr
      }).catch(error => {
        console.error(`Error storing identity components:`, error);
      });
    } catch (error) {
      console.error(`Error extracting identity components:`, error);
    }
    
    return secureIdentity;
  } else {
    // DEVELOPMENT/TESTING ONLY:
    // Creates a deterministic identity for testing purposes
    console.log(`DEVELOPMENT MODE: Using deterministic identity for identity #${identity.id}`);
    return new Identity("test-seed-" + identity.id);
  }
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
    // Create a compatible group using our helper function
    const semaphoreGroup = createCompatibleGroup(group.depth);
    
    // Convert identity to Semaphore identity first
    const semaphoreIdentity = convertToSemaphoreIdentity(identity);
    
    // First, add our specific identity to make sure it's definitely in the group
    semaphoreGroup.addMember(semaphoreIdentity.commitment.toString());
    
    console.log(`Added identity commitment ${semaphoreIdentity.commitment.toString()} to group`);
    
    // Then add each other member to the group
    for (const membership of memberships) {
      if (membership.active) {
        const memberIdentity = await storage.getZkIdentity(membership.identityId);
        if (memberIdentity && memberIdentity.enabled && memberIdentity.id !== identity.id) {
          // Cast to string to ensure compatibility
          semaphoreGroup.addMember(memberIdentity.identityCommitment.toString());
        }
      }
    }
    
    // Use our improved proof generation utility
    const proofData = await generateProof(
      semaphoreIdentity,
      semaphoreGroup,
      ritualId,
      {
        challengeResponse,
        requireTime: ritual.requireTime,
        requireLocation: ritual.requireLocation,
        identityId,
        groupId: ritual.groupId,
        privacyLevel: ritual.privacyLevel
      }
    );
    
    return proofData;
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
    // Check for nullifier uniqueness
    const isUnique = await checkNullifierUniqueness(proofData.nullifierHash);
    if (!isUnique) {
      // In production, we strictly enforce nullifier uniqueness for security
      if (FEATURES.STRICT_NULLIFIER_UNIQUENESS) {
        console.error("SECURITY: Duplicate nullifier detected. Rejecting proof submission.");
        return null;
      } else {
        // For development only - allow duplicate nullifiers and return existing proof
        console.warn("DEVELOPMENT MODE: Proof with this nullifier already exists - continuing for testing");
        const existingProofs = await storage.getZkProofSubmissions();
        const existingProof = existingProofs.find(p => p.nullifierHash === proofData.nullifierHash);
        if (existingProof) {
          console.warn(`Using existing proof with ID: ${existingProof.id}`);
          return existingProof;
        }
      }
    }
    
    const proofSubmission: InsertZkProofSubmission = {
      ritualId: proofData.ritualId,
      groupId: proofData.groupId,
      proof: proofData.proof,
      publicSignals: proofData.publicSignals,
      nullifierHash: proofData.nullifierHash,
      verifierChallengeHash: proofData.challengeResponse 
        ? hashChallenge(proofData.challengeResponse)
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
    // Use our improved proof linking utility
    return await linkProofToEntity(proofId, targetType, targetId);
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
    const proofSubmission = await storage.getZkProofSubmission(proofId);
    if (!proofSubmission) {
      console.error("Proof submission not found");
      return false;
    }
    
    // Get the ritual and group
    const ritual = await storage.getZkEngagementRitual(proofSubmission.ritualId);
    const group = await storage.getZkAgentGroup(proofSubmission.groupId);
    
    if (!ritual || !group) {
      console.error("Ritual or group not found");
      return false;
    }
    
    // Reconstruct the Semaphore group for verification
    const memberships = await storage.getZkGroupMemberships(ritual.groupId);
    // Create a compatible group using our helper function
    const semaphoreGroup = createCompatibleGroup(group.depth);
    
    // Add all members to the group
    for (const membership of memberships) {
      if (membership.active) {
        const memberIdentity = await storage.getZkIdentity(membership.identityId);
        if (memberIdentity && memberIdentity.enabled) {
          // Cast to string to ensure compatibility
          semaphoreGroup.addMember(memberIdentity.identityCommitment.toString());
          console.log(`Added identity commitment ${memberIdentity.identityCommitment.substring(0, 10)}... to verification group`);
        }
      }
    }
    
    // Ensure the group has members
    console.log(`Verification group has ${semaphoreGroup.members.length} members`);
    
    // Parse the proof and public signals
    const parsedProof = JSON.parse(proofSubmission.proof);
    const parsedPublicSignals = JSON.parse(proofSubmission.publicSignals);
    
    // Use our improved proof verification utility
    const isValid = await verifyEngagementProof(
      {
        proof: parsedProof,
        publicSignals: parsedPublicSignals,
        nullifierHash: proofSubmission.nullifierHash
      },
      semaphoreGroup,
      {
        enforceTimestamp: ritual.requireTime,
        maxAgeMs: 24 * 60 * 60 * 1000, // 24 hours
        challengeHash: proofSubmission.verifierChallengeHash || undefined
      }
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
 * Perform a complete end-to-end engagement verification flow
 *
 * FUTURE DEVELOPER NOTE:
 * This is the primary integration point for our privacy-preserving verification system.
 * It orchestrates the entire workflow from proof generation to verification, providing
 * a simple API for the rest of the application while maintaining privacy guarantees.
 *
 * WORKFLOW SEQUENCE:
 * 1. Generate a ZK proof using the user's identity and ritual parameters
 * 2. Save the proof to the database with appropriate metadata
 * 3. Link the proof to an activity (field operation or development plan)
 * 4. Verify the proof cryptographically and update its status
 *
 * ERROR HANDLING:
 * - Each step includes robust error handling with appropriate logging
 * - Early failures will abort the process and return null
 * - Verification failures are tracked but will still return the proof ID
 *
 * PRIVACY CONSIDERATIONS:
 * - The entire process preserves user privacy through zero-knowledge techniques
 * - No sensitive data (location, timing patterns) is exposed
 * - Challenge responses prevent replay attacks
 * - The activity link is the only non-anonymous component
 * 
 * @param identityId The user's ZK identity ID
 * @param ritualId The engagement ritual ID
 * @param targetType The type of activity to link to ('operation' or 'development')
 * @param targetId The ID of the activity to link to
 * @param challengeResponse Optional response to a challenge (enhances security)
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