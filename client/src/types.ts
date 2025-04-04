// Define types for our frontend application
export interface User {
  id: number;
  username: string;
  role: string | null;
  codeName?: string | null;
  accessCode?: string;
}

export interface TeamMember {
  id: number;
  userId: number;
  role: string;
  status: string;
  initials: string;
  color: string;
  codeName: string | null;
  clearanceLevel: string;
  specialization: string | null;
  fieldExperience: number;
  activeDeployment: boolean;
}

export interface OperationLog {
  id: number;
  operatorId: number;
  timestamp: string;
  message: string;
  isAlert: boolean;
}

export interface Objective {
  id: number;
  description: string;
  progress: number;
  priority: string;
  assignedToId: number;
}

export interface DevelopmentPlan {
  id: number;
  teamMemberId: number;
  title: string;
  description: string;
  skillCategory: string;
  priority: string;
  status: string;
  completionPercentage: number;
  startDate: string;
  targetDate: string;
  verificationStatus?: string;
  proofId?: number | null;
}

export interface FieldOperation {
  id: number;
  teamMemberId: number;
  codeName: string;
  description: string;
  location: string;
  status: string;
  securityLevel: string;
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
  verificationStatus?: string;
  proofId?: number | null;
}

export interface Message {
  id: number;
  senderId: number;
  timestamp: string;
  content: string;
  isClassified: boolean;
}

// Zero-Knowledge Protocol types
export interface ZkIdentity {
  id: number;
  userId: number;
  commitment: string;
  createdAt: string;
  name: string;
}

export interface ZkAgentGroup {
  id: number;
  name: string;
  description: string;
  createdAt: string;
}

export interface ZkGroupMembership {
  id: number;
  groupId: number;
  identityId: number;
  isActive: boolean;
  joinedAt: string;
}

export interface ZkEngagementRitual {
  id: number;
  groupId: number;
  name: string;
  description: string;
  verificationCircuit: string;
  createdAt: string;
  privacyLevel: string;
  requireTime: boolean;
  requireLocation: boolean;
}

export interface ZkProofSubmission {
  id: number;
  ritualId: number;
  groupId: number;
  nullifierHash: string;
  externalNullifier: string;
  proof: string;
  publicSignals: string;
  timestamp: string;
  verified: boolean;
}

export interface ZkBadge {
  id: number;
  name: string;
  description: string;
  requiredProofs: number;
  ritualId: number | null;
}

export interface ZkBadgeAward {
  id: number;
  userId: number;
  badgeId: number;
  awardedAt: string;
  proofCount: number;
  publiclyVisible: boolean;
}

// Encrypted Messaging types
export interface EncryptedMessage {
  id: number;
  priority: string | null;
  createdAt: string;
  groupId: number;
  senderId: number;
  encryptedContent: string;
  iv: string;
  ephemPublicKey: string;
  mac: string;
  messageType: string;
  threadId: string | null;
}