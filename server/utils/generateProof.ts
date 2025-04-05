/**
 * =========================================================================
 * ZERO-KNOWLEDGE ENGAGEMENT PROOF GENERATOR
 * =========================================================================
 * 
 * This utility generates privacy-respecting proofs of engagement using
 * the Semaphore protocol and custom ZK circuits.
 * 
 * NO GPS tracking | NO surveillance | NO behavioral monitoring
 * 
 * Functions:
 * 1. generateEngagementProof - Creates a ZK proof of engagement
 * 2. prepareProofInputs - Prepares inputs for the ZK circuit
 * 3. hashChallenge - Creates a hash of challenge responses
 * =========================================================================
 */

import { Identity } from "@semaphore-protocol/identity";
import { Group } from "@semaphore-protocol/group";
import { generateProof as generateSemaphoreProof } from "@semaphore-protocol/proof";
import { createHash } from "crypto";

// Type definition for Semaphore proof
interface SemaphoreFullProof {
  proof: any;
  publicSignals: any;
  nullifier?: string; // Semaphore v3 uses nullifier
  nullifierHash: string; // For compatibility with older versions
}

// Types for our proof data
interface EngagementProofData {
  identityId: number;
  ritualId: number;
  groupId: number;
  nullifierHash: string;
  proof: string;
  publicSignals: string;
  externalNullifier?: string;
  challengeResponse?: string;
  metadata: any;
}

/**
 * Generate a Zero-Knowledge proof of engagement
 * 
 * @param identity The Semaphore identity to use
 * @param group The Semaphore group the identity belongs to
 * @param ritualId The ID of the engagement ritual
 * @param options Additional options for the proof
 * @returns The generated proof data
 */
export async function generateEngagementProof(
  identity: Identity,
  group: Group,
  ritualId: number,
  options: {
    challengeResponse?: string;
    requireTime?: boolean;
    requireLocation?: boolean;
    identityId: number;
    groupId: number;
    privacyLevel: string;
  }
): Promise<EngagementProofData> {
  try {
    // Create unique external nullifier for this ritual
    const timestamp = Date.now();
    const externalNullifier = `ritual-${ritualId}-${timestamp}`;
    
    // Generate a signal based on the ritual and optional challenge
    const signalBase = `engage-${ritualId}`;
    let signal = signalBase;
    
    // If challenge response provided, include it in the signal (hashed)
    if (options.challengeResponse) {
      const challengeHash = createHash('sha256')
        .update(options.challengeResponse)
        .digest('hex');
      signal = `${signalBase}-${challengeHash}`;
    }
    
    // Generate the Semaphore proof
    // Cast to unknown first to avoid type mismatch errors with different library versions
    const rawProof = await generateSemaphoreProof(
      identity,
      group, 
      externalNullifier,
      signal
    );
    
    // Convert to our expected format
    const fullProof: SemaphoreFullProof = {
      proof: (rawProof as any).proof || {},
      publicSignals: (rawProof as any).publicSignals || [],
      nullifierHash: (rawProof as any).nullifierHash || (rawProof as any).nullifier || ''
    };
    
    // Create metadata that respects privacy
    const metadata: any = {
      timestamp: new Date().toISOString(), // Only include if time is required
      privacy: options.privacyLevel || 'HIGH',
      ritual: ritualId
    };
    
    // Only include minimal time information if required
    if (!options.requireTime) {
      delete metadata.timestamp;
    }
    
    // In case we're using a newer version of Semaphore with different property names
    const nullifierHash = fullProof.nullifierHash || fullProof.nullifier || 
      createHash('sha256').update(`${externalNullifier}-${identity.commitment}`).digest('hex');
    
    // Return the proof data with privacy protections
    return {
      identityId: options.identityId,
      ritualId,
      groupId: options.groupId,
      nullifierHash: nullifierHash,
      proof: JSON.stringify(fullProof.proof),
      publicSignals: JSON.stringify(fullProof.publicSignals),
      externalNullifier,
      challengeResponse: options.challengeResponse,
      metadata
    };
  } catch (error) {
    console.error("Error generating engagement proof:", error);
    throw new Error("Failed to generate engagement proof");
  }
}

/**
 * Prepare inputs for the ZK circuit
 * This creates the input values for the zk-engage.circom circuit
 */
export function prepareProofInputs(
  identity: Identity,
  merkleProof: any,
  options: {
    challengeResponse?: string;
    timestamp?: number;
  }
) {
  const timestamp = options.timestamp || Date.now();
  
  // Hash challenge response if provided, otherwise use zero
  const challengeHash = options.challengeResponse 
    ? BigInt('0x' + createHash('sha256').update(options.challengeResponse).digest('hex')).toString()
    : '0';
  
  // Prepare random blinding factor for enhanced privacy
  const randomBlinding = BigInt(Math.floor(Math.random() * 1000000)).toString();
  
  // Note: The actual properties of Identity may vary based on Semaphore version
  // This is a simplified implementation that would need to be adjusted for production
  return {
    identityNullifier: (identity as any).nullifier || '0',
    identityTrapdoor: (identity as any).trapdoor || '0',
    treePathIndices: merkleProof.pathIndices,
    treeSiblings: merkleProof.siblings,
    challengeResponse: challengeHash,
    engagementTimestamp: timestamp.toString(),
    randomBlinding
  };
}

/**
 * Hash a challenge response for use in proofs
 */
export function hashChallenge(challenge: string): string {
  return createHash('sha256').update(challenge).digest('hex');
}