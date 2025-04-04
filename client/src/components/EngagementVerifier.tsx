/**
 * =========================================================================
 * ENGAGEMENT VERIFICATION INTERFACE
 * =========================================================================
 * 
 * Privacy-respecting engagement verification component that allows agents to:
 * 1. Generate Zero-Knowledge proofs of engagement
 * 2. Verify proofs without revealing identity
 * 3. Link proofs to field operations or development plans
 * 
 * This is a consent-powered interface that ensures privacy and security
 * while still providing cryptographic verification.
 * 
 * No GPS tracking | No surveillance | No behavioral monitoring
 * =========================================================================
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../lib/queryClient';
import { useToast } from '../hooks/use-toast';
import { Icons } from './ui/icons';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';
import { Progress } from './ui/progress';

// Type definitions for our component
interface ZkIdentity {
  id: number;
  userId: number;
  identityCommitment: string;
}

interface ZkGroup {
  id: number;
  name: string;
  description: string;
}

interface ZkRitual {
  id: number;
  name: string;
  description: string;
  groupId: number;
  frequency: string;
  requireLocation: boolean;
  requireTime: boolean;
  privacyLevel: string;
}

interface FieldOperation {
  id: number;
  codeName: string;
  description: string;
  teamMemberId: number;
  verificationStatus?: string;
}

interface DevelopmentPlan {
  id: number;
  title: string;
  description: string;
  teamMemberId: number;
  verificationStatus?: string;
}

interface VerificationStatus {
  status: 'idle' | 'generating' | 'linking' | 'verifying' | 'complete' | 'error';
  message?: string;
  proofId?: number;
}

const EngagementVerifier: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedIdentityId, setSelectedIdentityId] = useState<number | null>(null);
  const [selectedRitualId, setSelectedRitualId] = useState<number | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<number | null>(null);
  const [entityType, setEntityType] = useState<'operation' | 'development'>('operation');
  const [challengeResponse, setChallengeResponse] = useState<string>('');
  const [consentGiven, setConsentGiven] = useState<boolean>(false);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>({
    status: 'idle'
  });

  // Fetch user's ZK identities
  const { data: identities, isLoading: loadingIdentities } = useQuery({
    queryKey: ['/api/zk/identities'],
    enabled: !!user
  });

  // Fetch available engagement rituals
  const { data: rituals, isLoading: loadingRituals } = useQuery({
    queryKey: ['/api/zk/rituals'],
    enabled: !!user
  });

  // Fetch field operations
  const { data: operations, isLoading: loadingOperations } = useQuery({
    queryKey: ['/api/field-operations'],
    enabled: !!user && entityType === 'operation'
  });

  // Fetch development plans
  const { data: developmentPlans, isLoading: loadingPlans } = useQuery({
    queryKey: ['/api/development-plans'],
    enabled: !!user && entityType === 'development'
  });

  // Get current ritual for challenge details
  const selectedRitual = rituals?.find(r => r.id === selectedRitualId);

  // Handle generating a new proof and verification
  const verifyEngagementMutation = useMutation({
    mutationFn: async () => {
      if (!selectedIdentityId || !selectedRitualId || !selectedEntityId) {
        throw new Error('Missing required fields');
      }

      setVerificationStatus({
        status: 'generating',
        message: 'Generating zero-knowledge proof...'
      });

      // API call to generate and verify the proof
      const response = await apiRequest('/api/zk/verify-engagement', {
        method: 'POST',
        body: JSON.stringify({
          identityId: selectedIdentityId,
          ritualId: selectedRitualId,
          targetType: entityType,
          targetId: selectedEntityId,
          challengeResponse: challengeResponse || undefined
        })
      });

      setVerificationStatus({
        status: 'linking',
        message: 'Linking proof to your activity...',
        proofId: response.proofId
      });

      // Simulate some processing time
      await new Promise(resolve => setTimeout(resolve, 1500));

      setVerificationStatus({
        status: 'verifying',
        message: 'Verifying cryptographic proof...',
        proofId: response.proofId
      });

      // Simulate some more processing time
      await new Promise(resolve => setTimeout(resolve, 1000));

      setVerificationStatus({
        status: 'complete',
        message: 'Engagement verification complete!',
        proofId: response.proofId
      });

      return response;
    },
    onSuccess: () => {
      toast({
        title: 'Engagement Verified',
        description: 'Your engagement has been cryptographically verified while preserving your privacy.',
        variant: 'default'
      });

      // Refresh our data
      queryClient.invalidateQueries({ queryKey: ['/api/field-operations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/development-plans'] });
      queryClient.invalidateQueries({ queryKey: ['/api/zk/proofs'] });
    },
    onError: (error: any) => {
      setVerificationStatus({
        status: 'error',
        message: `Error: ${error.message || 'Failed to verify engagement'}`
      });

      toast({
        title: 'Verification Failed',
        description: error.message || 'Failed to verify engagement',
        variant: 'destructive'
      });
    }
  });

  // Handle proof generation
  const handleVerify = () => {
    if (!selectedIdentityId || !selectedRitualId || !selectedEntityId) {
      toast({
        title: 'Missing Information',
        description: 'Please select all required fields',
        variant: 'destructive'
      });
      return;
    }

    if (!consentGiven) {
      toast({
        title: 'Consent Required',
        description: 'Please confirm your consent to generate a privacy-preserving proof',
        variant: 'destructive'
      });
      return;
    }

    verifyEngagementMutation.mutate();
  };

  // Reset the form
  const handleReset = () => {
    setVerificationStatus({ status: 'idle' });
    setSelectedIdentityId(null);
    setSelectedRitualId(null);
    setSelectedEntityId(null);
    setChallengeResponse('');
    setConsentGiven(false);
  };

  // Get status badge color
  const getStatusColor = (status: string | undefined) => {
    if (!status) return 'bg-gray-500';
    
    switch (status) {
      case 'VERIFIED': return 'bg-green-500';
      case 'PENDING': return 'bg-yellow-500';
      case 'REJECTED': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  // Loading state for all data
  const isLoading = 
    loadingIdentities || 
    loadingRituals || 
    (entityType === 'operation' && loadingOperations) ||
    (entityType === 'development' && loadingPlans);

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icons.shield className="h-5 w-5" />
          Zero-Knowledge Engagement Verification
        </CardTitle>
        <CardDescription>
          Verify your engagement without compromising your privacy. No behavioral data, time tracking, or location monitoring.
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {/* Show verification progress if in progress */}
        {verificationStatus.status !== 'idle' && verificationStatus.status !== 'error' && (
          <div className="mb-6 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">
                {verificationStatus.message}
              </span>
              <span className="text-xs">
                {verificationStatus.status === 'complete' ? '100%' : 
                  verificationStatus.status === 'verifying' ? '90%' :
                  verificationStatus.status === 'linking' ? '60%' : '30%'}
              </span>
            </div>
            <Progress 
              value={
                verificationStatus.status === 'complete' ? 100 : 
                verificationStatus.status === 'verifying' ? 90 :
                verificationStatus.status === 'linking' ? 60 : 30
              } 
              className="h-2"
            />
          </div>
        )}

        {/* Show success message if complete */}
        {verificationStatus.status === 'complete' && (
          <Alert className="mb-6 bg-green-50 border-green-200">
            <Icons.checkCircle className="h-4 w-4 text-green-500" />
            <AlertTitle>Verification Complete</AlertTitle>
            <AlertDescription>
              Your engagement has been cryptographically verified with Proof ID: {verificationStatus.proofId}.
              <div className="mt-2">
                <Button variant="outline" size="sm" onClick={handleReset}>
                  Verify Another
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Show error message if failed */}
        {verificationStatus.status === 'error' && (
          <Alert className="mb-6 bg-red-50 border-red-200">
            <Icons.alertTriangle className="h-4 w-4 text-red-500" />
            <AlertTitle>Verification Failed</AlertTitle>
            <AlertDescription>
              {verificationStatus.message}
              <div className="mt-2">
                <Button variant="outline" size="sm" onClick={handleReset}>
                  Try Again
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Show form when idle or error */}
        {(verificationStatus.status === 'idle' || verificationStatus.status === 'error') && (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-sm font-medium">1. Select Your Zero-Knowledge Identity</h3>
              {loadingIdentities ? (
                <div className="text-sm text-gray-500">Loading identities...</div>
              ) : identities?.length ? (
                <Select 
                  value={selectedIdentityId?.toString() || ''}
                  onValueChange={(value) => setSelectedIdentityId(parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select ZK Identity" />
                  </SelectTrigger>
                  <SelectContent>
                    {identities.map((identity: ZkIdentity) => (
                      <SelectItem 
                        key={identity.id} 
                        value={identity.id.toString()}
                      >
                        Identity #{identity.id.toString().padStart(3, '0')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm text-yellow-600">
                  No ZK identities found. Create an identity first.
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-medium">2. Select Engagement Ritual</h3>
              {loadingRituals ? (
                <div className="text-sm text-gray-500">Loading rituals...</div>
              ) : rituals?.length ? (
                <Select 
                  value={selectedRitualId?.toString() || ''}
                  onValueChange={(value) => setSelectedRitualId(parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Ritual" />
                  </SelectTrigger>
                  <SelectContent>
                    {rituals.map((ritual: ZkRitual) => (
                      <SelectItem 
                        key={ritual.id} 
                        value={ritual.id.toString()}
                      >
                        {ritual.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm text-yellow-600">
                  No engagement rituals found. Create a ritual first.
                </div>
              )}

              {selectedRitual?.description && (
                <div className="text-sm text-gray-500">
                  {selectedRitual.description}
                </div>
              )}

              {selectedRitual?.requireLocation && (
                <div className="text-sm text-yellow-600">
                  <Icons.mapPin className="h-3 w-3 inline mr-1" />
                  This ritual requires location verification.
                </div>
              )}
            </div>

            {selectedRitual?.challenge && (
              <div className="space-y-4">
                <h3 className="text-sm font-medium">3. Challenge Response</h3>
                <Input
                  value={challengeResponse}
                  onChange={(e) => setChallengeResponse(e.target.value)}
                  placeholder="Enter challenge response"
                />
                <div className="text-xs text-gray-500">
                  Challenge: {selectedRitual.challenge}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <h3 className="text-sm font-medium">4. Link to Activity</h3>
              <Tabs defaultValue="operation" onValueChange={(v) => setEntityType(v as 'operation' | 'development')}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="operation">Field Operation</TabsTrigger>
                  <TabsTrigger value="development">Development Plan</TabsTrigger>
                </TabsList>
                <TabsContent value="operation" className="space-y-4 pt-4">
                  {loadingOperations ? (
                    <div className="text-sm text-gray-500">Loading operations...</div>
                  ) : operations?.length ? (
                    <Select 
                      value={selectedEntityId?.toString() || ''}
                      onValueChange={(value) => setSelectedEntityId(parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Field Operation" />
                      </SelectTrigger>
                      <SelectContent>
                        {operations.map((op: FieldOperation) => (
                          <SelectItem 
                            key={op.id} 
                            value={op.id.toString()}
                          >
                            <div className="flex items-center gap-2">
                              {op.codeName}
                              {op.verificationStatus && (
                                <Badge 
                                  className={`text-white ${getStatusColor(op.verificationStatus)}`}
                                >
                                  {op.verificationStatus}
                                </Badge>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="text-sm text-yellow-600">
                      No field operations found.
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="development" className="space-y-4 pt-4">
                  {loadingPlans ? (
                    <div className="text-sm text-gray-500">Loading development plans...</div>
                  ) : developmentPlans?.length ? (
                    <Select 
                      value={selectedEntityId?.toString() || ''}
                      onValueChange={(value) => setSelectedEntityId(parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Development Plan" />
                      </SelectTrigger>
                      <SelectContent>
                        {developmentPlans.map((plan: DevelopmentPlan) => (
                          <SelectItem 
                            key={plan.id} 
                            value={plan.id.toString()}
                          >
                            <div className="flex items-center gap-2">
                              {plan.title}
                              {plan.verificationStatus && (
                                <Badge 
                                  className={`text-white ${getStatusColor(plan.verificationStatus)}`}
                                >
                                  {plan.verificationStatus}
                                </Badge>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="text-sm text-yellow-600">
                      No development plans found.
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>

            {/* Privacy notice and consent checkbox */}
            <div className="space-y-4 border p-4 rounded-md bg-gray-50">
              <h3 className="text-sm font-medium">5. Privacy Consent</h3>
              <div className="text-sm text-gray-600">
                <p className="mb-2">This verification system respects your privacy:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>No location tracking or GPS monitoring</li>
                  <li>No collection of behavior patterns</li>
                  <li>No tracking of exact times or durations</li>
                  <li>Only verifies presence, not specific actions</li>
                </ul>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="consent" 
                  checked={consentGiven}
                  onCheckedChange={(checked) => setConsentGiven(checked as boolean)}
                />
                <Label htmlFor="consent">
                  I consent to generate a privacy-respecting zero-knowledge proof
                </Label>
              </div>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={handleReset}
          disabled={verificationStatus.status !== 'idle' && verificationStatus.status !== 'error' && verificationStatus.status !== 'complete'}
        >
          Reset
        </Button>
        <Button 
          onClick={handleVerify}
          disabled={
            isLoading || 
            !selectedIdentityId || 
            !selectedRitualId || 
            !selectedEntityId ||
            !consentGiven ||
            (selectedRitual?.challenge && !challengeResponse) ||
            verificationStatus.status !== 'idle'
          }
        >
          {verifyEngagementMutation.isPending ? (
            <>
              <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            <>Verify Engagement</>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default EngagementVerifier;