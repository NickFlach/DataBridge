import React, { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import VoynichGlyph from './VoynichGlyph';
import { useEncryptedComms } from '@/hooks/useEncryptedComms';

// Types for the component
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

/**
 * EncryptedComms - A component for managing Zero-Knowledge Proof based communications
 * Allows users to create identities, join groups, participate in engagement rituals,
 * and earn badges through cryptographic proofs.
 */
export default function EncryptedComms() {
  const { toast } = useToast();
  const {
    identities,
    groups,
    rituals,
    badges,
    awards,
    activeTab,
    setActiveTab,
    isLoading,
    createIdentity,
    generateProof,
    toggleBadgeVisibility
  } = useEncryptedComms() as {
    identities: ZkIdentity[];
    groups: ZkAgentGroup[];
    rituals: ZkEngagementRitual[];
    badges: ZkBadge[];
    awards: ZkBadgeAward[];
    activeTab: string;
    setActiveTab: (tab: string) => void;
    isLoading: boolean;
    createIdentity: () => Promise<any>;
    generateProof: (identityId: number, ritualId: number) => Promise<any>;
    toggleBadgeVisibility: (awardId: number, isVisible: boolean) => Promise<any>;
  };

  const handleCreateIdentity = async () => {
    try {
      await createIdentity();
      toast({
        title: "Identity created",
        description: "Your new zero-knowledge identity was created successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create identity. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleGenerateProof = async (identityId: number, ritualId: number) => {
    try {
      await generateProof(identityId, ritualId);
      toast({
        title: "Proof submitted",
        description: "Your zero-knowledge proof was submitted successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate proof. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleToggleBadgeVisibility = async (awardId: number, isVisible: boolean) => {
    try {
      await toggleBadgeVisibility(awardId, isVisible);
      toast({
        title: "Badge visibility updated",
        description: `Badge is now ${isVisible ? 'public' : 'private'}.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update badge visibility. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden flex flex-col">
      <div className="p-3 border-b border-obsidian flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <VoynichGlyph symbol="⌘" color="phosphor" />
          <h2 className="text-phosphor font-alien text-sm">ENCRYPTED COMMS</h2>
        </div>
      </div>
      <div className="p-3 flex-grow overflow-y-auto">
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="identities">Identities</TabsTrigger>
          <TabsTrigger value="rituals">Engagement Rituals</TabsTrigger>
          <TabsTrigger value="proofs">Proofs</TabsTrigger>
          <TabsTrigger value="badges">Badges</TabsTrigger>
        </TabsList>
        
        {/* Identities Tab */}
        <TabsContent value="identities" className="space-y-4 p-2">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">My ZK Identities</h3>
            <Button onClick={handleCreateIdentity} disabled={isLoading}>
              Create New Identity
            </Button>
          </div>
          
          {identities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              You don't have any identities yet. Create your first zero-knowledge identity to get started.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {identities.map((identity) => (
                <Card key={identity.id} className="overflow-hidden border-2 border-dashed">
                  <CardHeader className="p-4 pb-0">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-base font-mono">ID: {identity.id}</CardTitle>
                      <Badge variant={identity.enabled ? "default" : "outline"}>
                        {identity.enabled ? "Active" : "Disabled"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="text-xs font-mono overflow-hidden text-ellipsis">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Commitment:</span>
                        <span className="truncate">{identity.identityCommitment.substring(0, 20)}...</span>
                      </div>
                      <div className="mt-2 text-muted-foreground">
                        Created: {new Date(identity.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        {/* Rituals Tab */}
        <TabsContent value="rituals" className="space-y-4 p-2">
          <h3 className="text-lg font-semibold">Available Engagement Rituals</h3>
          
          {rituals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No engagement rituals are currently available.
            </div>
          ) : (
            <div className="space-y-4">
              {rituals.map((ritual) => {
                const group = groups.find(g => g.id === ritual.groupId);
                
                return (
                  <Card key={ritual.id}>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex justify-between items-center">
                        <CardTitle>{ritual.name}</CardTitle>
                        <Badge>{ritual.status}</Badge>
                      </div>
                      <CardDescription>
                        Group: {group?.name || "Unknown"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 pt-2">
                      <p className="text-sm">{ritual.description}</p>
                      <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                        <div>
                          <span className="font-semibold">Start:</span>{" "}
                          {new Date(ritual.startDate).toLocaleDateString()}
                        </div>
                        <div>
                          <span className="font-semibold">End:</span>{" "}
                          {ritual.endDate ? new Date(ritual.endDate).toLocaleDateString() : "Ongoing"}
                        </div>
                      </div>
                      <div className="mt-4 p-4 bg-muted/50 rounded-md text-sm">
                        <p className="font-semibold">Verification Instructions:</p>
                        <p>{ritual.verificationInstruction}</p>
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 pt-0">
                      <div className="w-full space-y-2">
                        <p className="text-sm font-semibold">Choose an identity to generate proof:</p>
                        <div className="flex flex-wrap gap-2">
                          {identities.length === 0 ? (
                            <p className="text-sm text-muted-foreground">You need to create an identity first</p>
                          ) : (
                            identities.map((identity) => (
                              <Button
                                key={identity.id}
                                variant="outline"
                                size="sm"
                                onClick={() => handleGenerateProof(identity.id, ritual.id)}
                                disabled={!identity.enabled || isLoading}
                              >
                                Identity #{identity.id}
                              </Button>
                            ))
                          )}
                        </div>
                      </div>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
        
        {/* Proofs Tab */}
        <TabsContent value="proofs" className="space-y-4 p-2">
          <h3 className="text-lg font-semibold">Verification without Surveillance</h3>
          <div className="bg-black/10 dark:bg-white/5 p-6 rounded-lg">
            <div className="grid place-items-center mb-8">
              <VoynichGlyph size="lg" />
            </div>
            <div className="text-center space-y-4">
              <h4 className="text-xl font-semibold">Zero-Knowledge Proofs</h4>
              <p>
                Your proofs are private by design. They verify your engagement without revealing your identity, 
                location, or specific actions.
              </p>
              <p className="text-muted-foreground">
                When you generate a proof, only the fact that a valid team member completed the 
                engagement ritual is recorded - not which specific team member.
              </p>
            </div>
          </div>
          <div className="text-center p-4 border rounded-lg">
            <p className="text-sm text-muted-foreground">
              To generate a new proof, select an engagement ritual from the "Engagement Rituals" tab.
            </p>
          </div>
        </TabsContent>
        
        {/* Badges Tab */}
        <TabsContent value="badges" className="space-y-4 p-2">
          <h3 className="text-lg font-semibold">My Achievement Badges</h3>
          
          {badges.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              You haven't earned any badges yet. Complete engagement rituals to earn badges.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {awards.map((award) => {
                const badge = badges.find(b => b.id === award.badgeId);
                if (!badge) return null;
                
                return (
                  <Card key={award.id}>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex justify-between items-center">
                        <CardTitle>{badge.name}</CardTitle>
                        <Badge variant={award.publiclyVisible ? "default" : "outline"}>
                          {award.publiclyVisible ? "Public" : "Private"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-2">
                      <p className="text-sm">{badge.description}</p>
                      <div className="mt-2 text-sm">
                        <p>Proofs submitted: {award.proofCount}</p>
                        <p>Awarded: {new Date(award.awardedAt).toLocaleDateString()}</p>
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 pt-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleBadgeVisibility(award.id, !award.publiclyVisible)}
                      >
                        Make {award.publiclyVisible ? "Private" : "Public"}
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
}