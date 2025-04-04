import { Group } from "@semaphore-protocol/group";
import { Identity } from "@semaphore-protocol/identity";
import { generateProof, verifyProof } from "@semaphore-protocol/proof";

// Define our own FullProof interface to match what the library returns
interface FullProof {
  proof: any;
  publicSignals: any;
  nullifierHash: string;
}
import { storage } from "./storage";
import { 
  ZkIdentity, 
  ZkAgentGroup, 
  ZkGroupMembership, 
  ZkEngagementRitual, 
  ZkProofSubmission, 
  ZkBadge,
  ZkBadgeAward,
  EncryptedMessage,
  InsertZkIdentity,
  InsertZkAgentGroup,
  InsertZkGroupMembership,
  InsertZkEngagementRitual,
  InsertZkProofSubmission,
  InsertZkBadge,
  InsertZkBadgeAward,
  InsertEncryptedMessage
} from "@shared/schema";

/**
 * Generate a new Semaphore Identity
 * This combines a trapdoor, nullifier, and commitment for ZK proofs
 */
export function generateIdentity(): Identity {
  return new Identity();
}

/**
 * Create a new ZK Identity in the system
 * @param userId - The user ID to associate with this identity
 * @param identity - Optional Semaphore Identity (generated if not provided)
 */
export async function createZkIdentity(
  userId: number,
  identity?: Identity
): Promise<ZkIdentity> {
  // Generate a new identity if one wasn't provided
  const zkIdentity = identity || generateIdentity();
  
  // Store identity in database - we only need to store identityCommitment in DB
  // The actual trapdoor and nullifier should be kept private
  const insertIdentity: InsertZkIdentity = {
    userId,
    identityCommitment: zkIdentity.commitment.toString(),
    enabled: true,
    // Add created_at timestamp
    createdAt: new Date()
  };
  
  return storage.createZkIdentity(insertIdentity);
}

/**
 * Get or create a Semaphore Identity object from a database ZkIdentity
 * @param identity - The database identity record
 */
export function getIdentityFromRecord(identity: ZkIdentity): Identity {
  // Create a new Identity from the commitment
  // Note: In a real-world system, we would need to store the trapdoor and nullifier
  // securely with the user (client-side) as these are the private components.
  // Here we create a new identity since we only store the commitment in the database.
  return new Identity();
}

/**
 * Create a new ZK Agent Group
 * @param name - Group name
 * @param description - Group description
 * @param adminId - User ID of the group admin
 * @param initialMembers - Optional array of identity commitments to add initially
 * @param groupType - Type of group (defaults to "OPERATIONAL")
 */
export async function createZkAgentGroup(
  name: string,
  description: string,
  adminId: number,
  initialMembers: string[] = [],
  groupType: string = "OPERATIONAL"
): Promise<ZkAgentGroup> {
  // Create a new Semaphore group with depth 20 (supports ~1 million members)
  const group = new Group(20);
  
  // Add initial members if any
  for (const member of initialMembers) {
    group.addMember(member);
  }
  
  // Store group in database
  const insertGroup: InsertZkAgentGroup = {
    name,
    description,
    root: group.root.toString(),
    depth: 20,
    adminId,
    groupType
  };
  
  return storage.createZkAgentGroup(insertGroup);
}

/**
 * Add an identity to a group
 * @param groupId - The group ID
 * @param identityId - The identity ID to add
 */
export async function addIdentityToGroup(
  groupId: number,
  identityId: number
): Promise<ZkGroupMembership | null> {
  // Get the group and identity
  const group = await storage.getZkAgentGroup(groupId);
  const identity = await storage.getZkIdentity(identityId);
  
  if (!group || !identity) {
    return null;
  }
  
  // Reconstruct the Semaphore group
  const semaphoreGroup = await reconstructGroup(group.id);
  if (!semaphoreGroup) {
    return null;
  }
  
  // Add the member to the group
  const index = semaphoreGroup.addMember(identity.identityCommitment);
  
  // Update the group root in storage
  await storage.updateZkAgentGroup(group.id, {
    root: semaphoreGroup.root.toString()
  });
  
  // Create the membership record
  const insertMembership: InsertZkGroupMembership = {
    groupId,
    identityId,
    active: true,
    index
  };
  
  return storage.createZkGroupMembership(insertMembership);
}

/**
 * Reconstruct a Semaphore group from the database
 * @param groupId - The group ID to reconstruct
 */
export async function reconstructGroup(groupId: number): Promise<Group | null> {
  const group = await storage.getZkAgentGroup(groupId);
  if (!group) {
    return null;
  }
  
  // Create a new group with the same depth
  const semaphoreGroup = new Group(group.depth);
  
  // Get all active memberships
  const memberships = await storage.getZkGroupMemberships(groupId);
  const activeIdentityIds = memberships
    .filter(m => m.active)
    .map(m => m.identityId);
  
  // Add each identity commitment to the group
  for (const identityId of activeIdentityIds) {
    const identity = await storage.getZkIdentity(identityId);
    if (identity && identity.enabled) {
      semaphoreGroup.addMember(identity.identityCommitment);
    }
  }
  
  return semaphoreGroup;
}

/**
 * Create a new engagement ritual
 * @param ritual - The ritual data to create
 */
export async function createEngagementRitual(
  ritual: InsertZkEngagementRitual
): Promise<ZkEngagementRitual> {
  return storage.createZkEngagementRitual(ritual);
}

/**
 * Generate a ZK proof of engagement
 * @param identityId - The ID of the identity to use for proving
 * @param ritualId - The ID of the ritual being performed
 * @param externalNullifier - Optional external nullifier (prevents double-signaling)
 * @param signal - Optional signal data to include in the proof
 */
export async function generateEngagementProof(
  identityId: number,
  ritualId: number,
  externalNullifier?: string,
  signal?: string
): Promise<ZkProofSubmission | null> {
  // Get the necessary data
  const identity = await storage.getZkIdentity(identityId);
  const ritual = await storage.getZkEngagementRitual(ritualId);
  
  if (!identity || !ritual) {
    return null;
  }
  
  // Get the Semaphore group for this ritual
  const group = await reconstructGroup(ritual.groupId);
  if (!group) {
    return null;
  }
  
  // Create a Semaphore identity from the stored data
  const semaphoreIdentity = getIdentityFromRecord(identity);
  
  // Use the ritual ID as external nullifier if not provided
  const nullifier = externalNullifier || `ritual-${ritual.id}-${Date.now()}`;
  
  // Use a default signal if not provided
  const signalData = signal || `engagement-${Date.now()}`;
  
  try {
    // Generate the ZK proof
    const fullProof: FullProof = await generateProof(
      semaphoreIdentity,
      group,
      nullifier,
      signalData
    );
    
    // Verify the proof
    const verificationResult = await verifyProof(fullProof, group.depth);
    
    if (!verificationResult) {
      console.error("Proof verification failed");
      return null;
    }
    
    // Calculate the nullifier hash to prevent double submissions
    const nullifierHash = fullProof.nullifierHash;
    
    // Check if this nullifier has been used before
    const existingSubmission = await storage.getZkProofSubmissionByNullifierHash(nullifierHash);
    if (existingSubmission) {
      console.error("Proof with this nullifier has already been submitted");
      return null;
    }
    
    // Create the proof submission
    const submission: InsertZkProofSubmission = {
      ritualId,
      groupId: ritual.groupId,
      proof: JSON.stringify(fullProof.proof),
      publicSignals: JSON.stringify(fullProof.publicSignals),
      nullifierHash,
      verifierChallengeHash: nullifier,
      metadata: {
        signal: signalData,
        timestamp: new Date().toISOString()
      }
    };
    
    // Store and return the proof submission
    const result = await storage.createZkProofSubmission(submission);
    
    // Auto-verify the proof since we already verified it
    await storage.verifyZkProofSubmission(result.id, true);
    
    // Check if this deserves a badge
    await checkForBadgeAward(identity.userId, ritual.id);
    
    return result;
  } catch (error) {
    console.error("Error generating or verifying proof:", error);
    return null;
  }
}

/**
 * Verify a proof submission
 * @param submissionId - The ID of the submission to verify
 */
export async function verifySubmission(
  submissionId: number
): Promise<boolean> {
  const submission = await storage.getZkProofSubmission(submissionId);
  if (!submission) {
    return false;
  }
  
  // Get the ritual and group
  const ritual = await storage.getZkEngagementRitual(submission.ritualId);
  if (!ritual) {
    return false;
  }
  
  // Reconstruct the group
  const group = await reconstructGroup(ritual.groupId);
  if (!group) {
    return false;
  }
  
  try {
    // Parse the proof data
    const proof = JSON.parse(submission.proof);
    const publicSignals = JSON.parse(submission.publicSignals);
    
    // Verify the proof
    const fullProof: FullProof = {
      proof,
      publicSignals,
      nullifierHash: submission.nullifierHash
    };
    
    const verificationResult = await verifyProof(fullProof, group.depth);
    
    // Update the submission verification status
    await storage.verifyZkProofSubmission(submission.id, verificationResult);
    
    return verificationResult;
  } catch (error) {
    console.error("Error verifying proof:", error);
    return false;
  }
}

/**
 * Create a badge for a ritual
 * @param badge - The badge data to create
 */
export async function createBadge(
  badge: InsertZkBadge
): Promise<ZkBadge> {
  return storage.createZkBadge(badge);
}

/**
 * Check if a user should be awarded a badge for their ritual participation
 * @param userId - The user ID
 * @param ritualId - The ritual ID
 */
async function checkForBadgeAward(
  userId: number,
  ritualId: number
): Promise<ZkBadgeAward | null> {
  // Get all verified proofs for this user and ritual
  const allProofs = await storage.getZkProofSubmissions(ritualId);
  
  // Get all identity IDs for this user
  const userIdentities = await storage.getZkIdentities(userId);
  const userIdentityIds = userIdentities.map(identity => identity.id);
  
  // Filter proofs to only include those from this user's identities
  // This is complex because ZK proofs don't directly link to user,
  // but we can link through group memberships
  const userProofCount = await getUserProofCount(userId, ritualId);
  
  // Get badges for this ritual
  const badges = await storage.getZkBadges(ritualId);
  
  // Find eligible badges the user doesn't already have
  for (const badge of badges) {
    if (userProofCount >= badge.requiredProofs) {
      // Check if user already has this badge
      const existingAwards = await storage.getZkBadgeAwards(userId, badge.id);
      
      if (existingAwards.length === 0) {
        // Award the badge
        const award: InsertZkBadgeAward = {
          badgeId: badge.id,
          userId,
          proofCount: userProofCount,
          publiclyVisible: true
        };
        
        return storage.createZkBadgeAward(award);
      } else {
        // Update the proof count if it's changed
        const existingAward = existingAwards[0];
        if (existingAward.proofCount !== userProofCount) {
          return storage.updateZkBadgeAward(existingAward.id, {
            proofCount: userProofCount
          });
        }
      }
    }
  }
  
  return null;
}

/**
 * Get the count of verified proofs for a user in a ritual
 * @param userId - The user ID
 * @param ritualId - The ritual ID
 */
async function getUserProofCount(
  userId: number,
  ritualId: number
): Promise<number> {
  // Get all user identities
  const identities = await storage.getZkIdentities(userId);
  
  // Get all memberships for these identities
  let count = 0;
  for (const identity of identities) {
    const memberships = await storage.getZkGroupMemberships(undefined, identity.id);
    
    // For each membership, check for verified proofs
    for (const membership of memberships.filter(m => m.active)) {
      const ritual = await storage.getZkEngagementRitual(ritualId);
      
      if (ritual && ritual.groupId === membership.groupId) {
        // Get verified proofs for this ritual/group combination
        const proofs = await storage.getZkProofSubmissions(ritualId, membership.groupId);
        const verifiedProofs = proofs.filter(p => p.verified);
        
        // Since proofs are anonymous, we can't directly tie them to the identity
        // In a real implementation, we'd need to use the nullifier hash to determine
        // which proofs were generated by a specific identity
        // For now, we'll just count all verified proofs for groups the user is a member of
        count += verifiedProofs.length;
      }
    }
  }
  
  return count;
}

/**
 * Send an encrypted message to a group
 * @param senderId - The identity ID of the sender
 * @param groupId - The group ID to send to
 * @param encryptedContent - The encrypted message content
 * @param iv - Initialization vector
 * @param ephemPublicKey - Ephemeral public key
 * @param mac - Message authentication code
 * @param messageType - Type of message (OPERATIONAL, TACTICAL, etc.)
 * @param threadId - Optional thread ID for message threading
 * @param priority - Message priority level
 */
export async function sendEncryptedMessage(
  senderId: number,
  groupId: number,
  encryptedContent: string,
  iv: string,
  ephemPublicKey: string,
  mac: string,
  messageType: string = "OPERATIONAL",
  threadId?: string,
  priority: string = "MEDIUM"
): Promise<EncryptedMessage | null> {
  // Verify the sender is part of the group
  const memberships = await storage.getZkGroupMemberships(groupId, senderId);
  if (!memberships.length || !memberships.some(m => m.active)) {
    console.error("Sender is not an active member of the group");
    return null;
  }
  
  // Create the message
  const message: InsertEncryptedMessage = {
    senderId,
    groupId,
    encryptedContent,
    iv,
    ephemPublicKey,
    mac,
    messageType,
    threadId: threadId || null,
    priority
  };
  
  return storage.createEncryptedMessage(message);
}

/**
 * Get encrypted messages for a group
 * @param groupId - The group ID
 * @param identityId - Optional identity ID to filter by sender
 */
export async function getEncryptedMessages(
  groupId: number,
  identityId?: number
): Promise<EncryptedMessage[]> {
  return storage.getEncryptedMessages(groupId, identityId);
}

/**
 * Get a specific encrypted message
 * @param messageId - The message ID
 */
export async function getEncryptedMessage(
  messageId: number
): Promise<EncryptedMessage | null> {
  return storage.getEncryptedMessage(messageId) || null;
}