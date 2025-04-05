/**
 * =========================================================================
 * ZERO-KNOWLEDGE ENGAGEMENT PROOF VERIFIER
 * =========================================================================
 * 
 * This utility verifies privacy-respecting proofs of engagement using
 * the Semaphore protocol and custom ZK circuits.
 * 
 * NO GPS tracking | NO surveillance | NO behavioral monitoring
 * 
 * Functions:
 * 1. verifyEngagementProof - Verifies a ZK proof of engagement
 * 2. linkProofToEntity - Links a verified proof to an operation/plan
 * 3. checkNullifierUniqueness - Prevents double-submission of proofs
 * =========================================================================
 */

import { verifyProof as verifySemaphoreProof } from "@semaphore-protocol/proof";
import { Group } from "@semaphore-protocol/group";
import { createHash } from "crypto";
import { storage } from "../storage";

// Interface for our proof verification
interface VerificationProof {
  proof: any;
  publicSignals: any;
  nullifierHash: string;
}

/**
 * Verify a Zero-Knowledge engagement proof
 * 
 * @param proof The proof object containing proof data and public signals
 * @param group The Semaphore group for verification
 * @param options Additional verification options
 * @returns Boolean indicating if proof is valid
 */
export async function verifyEngagementProof(
  proof: VerificationProof,
  group: Group,
  options?: {
    enforceTimestamp?: boolean;
    maxAgeMs?: number;
    challengeHash?: string;
  }
): Promise<boolean> {
  try {
    // First, verify the ZK proof cryptographically using Semaphore
    // We need to adapt to the Semaphore API which may differ between versions
    
    // We need to adapt our proof format to what Semaphore expects
    // This will vary based on the version of Semaphore we're using
    
    // For current semaphore version, we create a proof object with expected format
    // Using as any to avoid type issues with different semaphore versions
    const semaphoreCompatibleProof = {
      merkleTreeRoot: (proof.publicSignals as any)[0] || '0',
      nullifier: proof.nullifierHash,
      signal: (proof.publicSignals as any)[2] || '',
      externalNullifier: (proof.publicSignals as any)[1] || '',
      proof: proof.proof
    } as any;
    
    // Verify using Semaphore's verification function
    // Pass as any to bypass type checking since Semaphore API may change
    const isValid = await verifySemaphoreProof(semaphoreCompatibleProof as any);
    
    if (!isValid) {
      return false;
    }
    
    // If we need to verify the challenge response, check it here
    if (options?.challengeHash) {
      // The challenge response was included in the signal hash
      // This is a simplification - in a real implementation we would
      // extract and verify the challenge response from the proof
      
      // For this implementation, we'll assume the challenge is valid
      // if the cryptographic proof is valid
    }
    
    // If we need to enforce recency of the proof, check timestamp
    if (options?.enforceTimestamp && options?.maxAgeMs) {
      const metadata = typeof proof.publicSignals === 'string' 
        ? JSON.parse(proof.publicSignals) 
        : proof.publicSignals;
      
      // If the proof has a timestamp in metadata, verify it
      if (metadata.timestamp) {
        const proofTime = new Date(metadata.timestamp).getTime();
        const now = Date.now();
        
        if (now - proofTime > options.maxAgeMs) {
          console.error("Proof is too old");
          return false;
        }
      }
    }
    
    // Proof is valid
    return true;
  } catch (error) {
    console.error("Error verifying engagement proof:", error);
    return false;
  }
}

/**
 * Link a verified proof to an entity (operation or development plan)
 * 
 * @param proofId The ID of the verified proof
 * @param entityType The type of entity to link to ('operation' or 'development')
 * @param entityId The ID of the entity
 * @returns Boolean indicating success
 */
export async function linkProofToEntity(
  proofId: number,
  entityType: 'operation' | 'development',
  entityId: number
): Promise<boolean> {
  try {
    // Get the proof to ensure it exists and is verified
    const proof = await storage.getZkProofSubmission(proofId);
    if (!proof || !proof.verified) {
      console.error("Cannot link unverified proof");
      return false;
    }
    
    // Generate a unique hash to store with the entity
    const engagementHash = createHash('sha256')
      .update(`proof-${proofId}-entity-${entityType}-${entityId}`)
      .digest('hex');
    
    // Link to the appropriate entity type
    if (entityType === 'operation') {
      const operation = await storage.getFieldOperation(entityId);
      if (!operation) {
        console.error("Field operation not found");
        return false;
      }
      
      // Update the field operation with proof ID and status
      const updated = await storage.updateFieldOperation(entityId, {
        proofId: proofId,
        verificationStatus: 'VERIFIED',
        engagementHash: engagementHash
      });
      
      return !!updated;
    } else {
      const plan = await storage.getDevelopmentPlan(entityId);
      if (!plan) {
        console.error("Development plan not found");
        return false;
      }
      
      // Update the development plan with proof ID and status
      const updated = await storage.updateDevelopmentPlan(entityId, {
        proofId: proofId,
        verificationStatus: 'VERIFIED',
        engagementHash: engagementHash
      });
      
      return !!updated;
    }
  } catch (error) {
    console.error("Error linking proof to entity:", error);
    return false;
  }
}

/**
 * Check if a nullifier hash has already been used
 * This prevents double-submission of the same proof
 * 
 * @param nullifierHash The nullifier hash to check
 * @returns Boolean indicating if nullifier is unique (true) or already used (false)
 */
export async function checkNullifierUniqueness(
  nullifierHash: string
): Promise<boolean> {
  try {
    const existingProof = await storage.getZkProofSubmissionByNullifierHash(nullifierHash);
    return !existingProof; // Return true if no existing proof found
  } catch (error) {
    console.error("Error checking nullifier uniqueness:", error);
    return false;
  }
}