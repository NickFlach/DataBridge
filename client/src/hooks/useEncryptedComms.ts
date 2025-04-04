import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useWebSocket } from '@/context/WebSocketContext';

// Types for ZK Engagement Protocol
interface ZkIdentity {
  id: number;
  userId: number;
  identityCommitment: string;
  trapdoor: string;
  nullifier: string;
  enabled: boolean;
  createdAt: Date;
}

interface ZkAgentGroup {
  id: number;
  name: string;
  description: string;
  root: string;
  depth: number;
  adminId: number;
  groupType: string;
  createdAt: Date;
}

interface ZkEngagementRitual {
  id: number;
  name: string;
  description: string;
  groupId: number;
  status: string;
  startDate: Date;
  endDate: Date | null;
  creatorId: number;
  requiredProofCount: number;
  verificationInstruction: string;
  metadata: any;
  createdAt: Date;
}

interface ZkBadge {
  id: number;
  name: string;
  description: string;
  ritualId: number;
  imageUrl: string | null;
  requiredProofs: number;
  creatorId: number;
  metadata: any;
  createdAt: Date;
}

interface ZkBadgeAward {
  id: number;
  userId: number;
  badgeId: number;
  awardedAt: Date;
  proofCount: number;
  publiclyVisible: boolean;
}

interface EncryptedMessage {
  id: number;
  groupId: number;
  senderId: number;
  encryptedContent: string;
  timestamp: Date;
  senderCommitment: string;
  nullifierHash: string;
  zkProof: string;
}

/**
 * Custom hook for managing Zero-Knowledge Engagement Protocol
 * Provides access to identities, groups, rituals, badges, and functionality
 * to create proofs and manage badge visibility.
 */
export default function useEncryptedComms() {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('identities');
  const { socket } = useWebSocket();
  const [messages, setMessages] = useState<EncryptedMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  
  // Fetch team members to get codenames
  const {
    data: teamMembers = [],
    isLoading: isLoadingTeamMembers,
  } = useQuery({
    queryKey: ['/api/team'],
    enabled: isAuthenticated,
  });

  // Fetch user's ZK identities
  const {
    data: identities = [],
    isLoading: isLoadingIdentities,
    isError: isIdentitiesError,
  } = useQuery({
    queryKey: ['/api/zk/identities'],
    enabled: isAuthenticated,
  });

  // Fetch agent groups
  const {
    data: groups = [],
    isLoading: isLoadingGroups,
    isError: isGroupsError,
  } = useQuery({
    queryKey: ['/api/zk/groups'],
    enabled: isAuthenticated,
  });

  // Fetch engagement rituals
  const {
    data: rituals = [],
    isLoading: isLoadingRituals,
    isError: isRitualsError,
  } = useQuery({
    queryKey: ['/api/zk/rituals'],
    enabled: isAuthenticated,
  });

  // Fetch badges
  const {
    data: badges = [],
    isLoading: isLoadingBadges,
    isError: isBadgesError,
  } = useQuery({
    queryKey: ['/api/zk/badges'],
    enabled: isAuthenticated,
  });

  // Fetch badge awards
  const {
    data: awards = [],
    isLoading: isLoadingAwards,
    isError: isAwardsError,
  } = useQuery({
    queryKey: ['/api/zk/awards'],
    enabled: isAuthenticated,
  });

  // Create a new ZK identity
  const createIdentityMutation = useMutation({
    mutationFn: async (data: { codeName?: string } | undefined) => {
      // Ensure we send a properly formatted object
      console.log("Creating identity with payload:", data);
      return apiRequest('POST', '/api/zk/identities', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/zk/identities'] });
      queryClient.invalidateQueries({ queryKey: ['/api/team'] }); // Refresh team members if codename was updated
    },
    onError: (error: any) => {
      console.error("Error creating identity:", error);
      throw error; // Re-throw to handle in component
    }
  });

  // Generate a proof for an engagement ritual
  const generateProofMutation = useMutation({
    mutationFn: async ({ identityId, ritualId }: { identityId: number; ritualId: number }) => {
      return apiRequest('POST', '/api/zk/proofs', { identityId, ritualId });
    },
    onSuccess: () => {
      // Invalidate both proofs and badges, as a new proof might earn a badge
      queryClient.invalidateQueries({ queryKey: ['/api/zk/proofs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/zk/awards'] });
    },
    onError: (error: any) => {
      console.error("Error generating proof:", error);
      throw error; // Re-throw to handle in component
    }
  });

  // Toggle badge visibility
  const toggleBadgeVisibilityMutation = useMutation({
    mutationFn: async ({ awardId, isVisible }: { awardId: number; isVisible: boolean }) => {
      return apiRequest('PATCH', `/api/zk/awards/${awardId}`, { publiclyVisible: isVisible });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/zk/awards'] });
    },
  });

  // Create identity function
  const createIdentity = async (codeName?: string) => {
    try {
      const payload = codeName ? { codeName } : undefined;
      return await createIdentityMutation.mutateAsync(payload);
    } catch (error) {
      console.error("Error in createIdentity:", error);
      throw error; // Re-throw to be handled by the caller
    }
  };

  // Generate proof function
  const generateProof = async (identityId: number, ritualId: number) => {
    return generateProofMutation.mutateAsync({ identityId, ritualId });
  };

  // Toggle badge visibility function
  const toggleBadgeVisibility = async (awardId: number, isVisible: boolean) => {
    return toggleBadgeVisibilityMutation.mutateAsync({ awardId, isVisible });
  };

  // Encrypted messages functions
  const sendEncryptedMessage = async (message: string, identityId: number, groupId: number) => {
    if (!message.trim() || !identityId || !groupId) {
      console.warn('Missing required parameters for encrypted message');
      return;
    }
    
    // Check socket more gracefully
    if (!socket) {
      console.debug('WebSocket not initialized yet');
      throw new Error('Secure messaging connection unavailable - please try again');
    }
    
    if (typeof socket.emit !== 'function') {
      console.debug('WebSocket missing emit method');
      throw new Error('Secure messaging protocol incompatible - please reload');
    }
    
    try {
      socket.emit('send_encrypted_message', {
        content: message,
        identityId,
        groupId
      });
      setMessageInput('');
      return true;
    } catch (error) {
      console.error('Error sending encrypted message:', error);
      throw error;
    }
  };

  // Fetch encrypted messages
  const { 
    data: encryptedMessages = [],
    isLoading: isLoadingMessages,
    isError: isMessagesError,
    refetch: refetchMessages
  } = useQuery({
    queryKey: ['/api/zk/messages', selectedGroupId],
    queryFn: async () => {
      if (!selectedGroupId) return [];
      return apiRequest('GET', `/api/zk/messages?groupId=${selectedGroupId}`);
    },
    enabled: isAuthenticated && selectedGroupId !== null,
  });

  const isLoading =
    isLoadingIdentities ||
    isLoadingGroups ||
    isLoadingRituals ||
    isLoadingBadges ||
    isLoadingAwards ||
    isLoadingTeamMembers ||
    createIdentityMutation.isPending ||
    generateProofMutation.isPending ||
    toggleBadgeVisibilityMutation.isPending;

  const isError =
    isIdentitiesError ||
    isGroupsError ||
    isRitualsError ||
    isBadgesError ||
    isAwardsError ||
    isMessagesError;
    
  // WebSocket event listener for new encrypted messages
  useEffect(() => {
    // Don't show the console warning when socket is null during initial render
    // Only log if socket exists but is missing expected methods
    if (socket && (typeof socket.on !== 'function' || typeof socket.off !== 'function')) {
      console.debug('WebSocket instance missing required on/off methods');
      return;
    }
    
    // If socket is null, just return without any warning
    if (!socket) {
      return;
    }
    
    // Listen for new encrypted messages
    const handleNewEncryptedMessage = (message: EncryptedMessage) => {
      if (message.groupId === selectedGroupId) {
        setMessages(prevMessages => [...prevMessages, message]);
        refetchMessages();
      }
    };
    
    try {
      socket.on('new_encrypted_message', handleNewEncryptedMessage);
      
      return () => {
        if (socket && typeof socket.off === 'function') {
          socket.off('new_encrypted_message', handleNewEncryptedMessage);
        }
      };
    } catch (error) {
      console.error('Error setting up WebSocket listener:', error);
    }
  }, [socket, selectedGroupId, refetchMessages]);

  return {
    // Data
    identities,
    groups,
    rituals,
    badges,
    awards,
    teamMembers,
    user,
    messages: [...messages, ...(Array.isArray(encryptedMessages) ? encryptedMessages : [])],
    
    // UI state
    activeTab,
    setActiveTab,
    messageInput,
    setMessageInput,
    selectedGroupId,
    setSelectedGroupId,
    
    // Loading and error states
    isLoading,
    isError,
    
    // Actions
    createIdentity,
    generateProof,
    toggleBadgeVisibility,
    sendEncryptedMessage,
    refetchMessages,
  };
}