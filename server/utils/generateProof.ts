/**
 * Zero-Knowledge Proof Generation Utility
 * 
 * This utility generates ZK proofs for engagement verification using the Semaphore protocol.
 */

import { Identity } from "@semaphore-protocol/identity";
import { Group } from "@semaphore-protocol/group";
import { generateProof as generateSemaphoreProof } from "@semaphore-protocol/proof";
import crypto from "crypto";

/**
 * Options for proof generation
 */
export interface ProofGenerationOptions {
  requireTime?: boolean;
  requireLocation?: boolean;
  identityId: number;
  groupId: number;
  challengeResponse?: string;
  privacyLevel?: string;
}

/**
 * Generate a proof of engagement
 * @param identity The Semaphore identity to use
 * @param group The Semaphore group to prove membership in
 * @param externalNullifier The external nullifier (e.g., ritual ID)
 * @param options Additional options
 */
export async function generateProof(
  identity: Identity,
  group: Group,
  externalNullifier: number | string,
  options: ProofGenerationOptions
) {
  try {
    // Create a short signal string (must be less than 32 bytes for Semaphore)
    // We'll use a simple string that's guaranteed to be short
    const signal = `zk-verify-${options.identityId}`;
    
    // Use a simple external nullifier string
    // The important constraint here is that it must be less than 32 bytes
    const externalNullifierStr = `ritual-${externalNullifier}`;
    
    // Generate the Semaphore proof
    const fullProof = await generateSemaphoreProof(
      identity,
      group,
      externalNullifierStr,
      signal
    );
    
    // Extract the properties we need
    const { nullifier } = fullProof;
    
    // Return the proof data in our expected format
    return {
      identityId: options.identityId,
      ritualId: typeof externalNullifier === 'number' ? externalNullifier : parseInt(externalNullifier),
      groupId: options.groupId,
      nullifierHash: nullifier,
      proof: JSON.stringify(fullProof),
      publicSignals: JSON.stringify([nullifier, externalNullifierStr, signal]),
      externalNullifier: externalNullifierStr,
      challengeResponse: options.challengeResponse,
      metadata: {
        privacyLevel: options.privacyLevel || 'HIGH',
        signal: signal.substring(0, 10) + '...' // Only store a truncated version for reference
      }
    };
  } catch (error) {
    console.error("Error generating proof:", error);
    return null;
  }
}

/**
 * Hash a challenge response to prevent storing plaintext responses
 * @param challenge The challenge response to hash
 * @returns A hash of the challenge response
 */
export function hashChallenge(challenge: string): string {
  return crypto.createHash('sha256').update(challenge).digest('hex');
}