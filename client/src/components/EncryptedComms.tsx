import React, { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import VoynichGlyph from './VoynichGlyph';
import useEncryptedComms from '@/hooks/useEncryptedComms';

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
  const [selectedIdentityId, setSelectedIdentityId] = useState<number | string>('');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const {
    identities,
    groups,
    rituals,
    badges,
    awards,
    teamMembers,
    user,
    messages,
    activeTab,
    setActiveTab,
    messageInput,
    setMessageInput,
    selectedGroupId,
    setSelectedGroupId,
    isLoading,
    createIdentity,
    generateProof,
    toggleBadgeVisibility,
    sendEncryptedMessage,
    refetchMessages
  } = useEncryptedComms() as {
    identities: ZkIdentity[];
    groups: ZkAgentGroup[];
    rituals: ZkEngagementRitual[];
    badges: ZkBadge[];
    awards: ZkBadgeAward[];
    teamMembers: any[];
    user: any;
    messages: any[];
    activeTab: string;
    setActiveTab: (tab: string) => void;
    messageInput: string;
    setMessageInput: (input: string) => void;
    selectedGroupId: number | null;
    setSelectedGroupId: (id: number | null) => void;
    isLoading: boolean;
    createIdentity: (codeName?: string) => Promise<any>;
    generateProof: (identityId: number, ritualId: number) => Promise<any>;
    toggleBadgeVisibility: (awardId: number, isVisible: boolean) => Promise<any>;
    sendEncryptedMessage: (message: string, identityId: number, groupId: number) => Promise<void>;
    refetchMessages: () => void;
  };

  // Function to generate a random codename
  const generateCodename = () => {
    const prefixes = ["ALPHA", "BRAVO", "CHARLIE", "DELTA", "ECHO", "FOXTROT", "GOLF", "HOTEL", 
                      "INDIA", "JULIETT", "KILO", "LIMA", "MIKE", "NOVEMBER", "OSCAR", "PAPA", 
                      "QUEBEC", "ROMEO", "SIERRA", "TANGO", "UNIFORM", "VICTOR", "WHISKEY", "XRAY", 
                      "YANKEE", "ZULU"];
    
    const adjectives = ["SILENT", "PHANTOM", "SHADOW", "CRYPTIC", "STEALTH", "OBSCURE", "HIDDEN", "VEILED", 
                        "COVERT", "PHANTOM", "GHOST", "MASKED", "EMBER", "OBSIDIAN", "ONYX", "CIPHER", 
                        "WHISPER", "PHANTOM", "QUANTUM", "NEBULA", "VOID", "NOVA", "ZENITH", "AURORA"];
    
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomAdjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const randomNumber = Math.floor(Math.random() * 999) + 1;
    
    return `${randomPrefix}-${randomAdjective}-${randomNumber.toString().padStart(3, '0')}`;
  };

  const handleCreateIdentity = async () => {
    try {
      // Check if the current user already has a team member profile with a codename
      const currentUserTeamMember = teamMembers.find(tm => tm.userId === user?.id);
      let codeName;
      
      // Check if codeName property exists and use it
      if (currentUserTeamMember && 'codeName' in currentUserTeamMember && currentUserTeamMember.codeName) {
        // If the user already has a codeName, use it
        codeName = currentUserTeamMember.codeName;
        console.log("Using existing team member codename:", codeName);
      } else {
        // Generate a random codename if no team member exists or no codeName property
        codeName = generateCodename();
        console.log("Generated random codename:", codeName);
      }
      
      // Create identity with the codename
      await createIdentity(codeName);
      
      toast({
        title: "CODENAME ACTIVATED",
        description: `Your secure codename ${codeName} has been established with cryptographic protection.`,
        duration: 5000,
        className: "bg-black border border-phosphor text-phosphor font-mono"
      });
    } catch (error) {
      toast({
        title: "SECURITY PROTOCOL FAILURE",
        description: "Cryptographic identity generation failed. Please try again.",
        variant: "destructive",
        duration: 3000,
        className: "bg-black border border-red-800 text-red-400 font-mono"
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
  
  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedIdentityId || !selectedGroupId) return;
    
    try {
      // Reset connection error if it exists
      if (connectionError) {
        setConnectionError(null);
      }
      
      await sendEncryptedMessage(
        messageInput, 
        typeof selectedIdentityId === 'string' ? parseInt(selectedIdentityId) : selectedIdentityId, 
        selectedGroupId
      );
      
      // Clear the input field after sending
      setMessageInput('');
      
      // Refresh messages
      refetchMessages();
      
      toast({
        title: "Message Transmitted",
        description: "Your encrypted message has been securely transmitted.",
        className: "bg-black border border-phosphor text-phosphor font-mono",
        duration: 3000
      });
    } catch (error: any) {
      console.error("Error sending message:", error);
      
      // Check if the error is specifically a connection error
      if (error.message && error.message.includes("connection") || error.message?.includes("WebSocket")) {
        setConnectionError("SECURE CHANNEL UNAVAILABLE: WebSocket connection failed. Verify network connectivity and try again.");
      } else {
        toast({
          title: "Transmission Failed",
          description: error.message || "Could not send your encrypted message. Please try again.",
          variant: "destructive",
          className: "bg-black border border-red-800 text-red-400 font-mono"
        });
      }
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
        <TabsList className="grid grid-cols-5 w-full bg-black/30 border border-phosphor/20">
          <TabsTrigger value="identities" className="data-[state=active]:bg-black/50 data-[state=active]:text-phosphor font-mono text-xs">CODENAMES</TabsTrigger>
          <TabsTrigger value="rituals" className="data-[state=active]:bg-black/50 data-[state=active]:text-amber font-mono text-xs">PROTOCOLS</TabsTrigger>
          <TabsTrigger value="proofs" className="data-[state=active]:bg-black/50 data-[state=active]:text-phosphor font-mono text-xs">VERIFICATION</TabsTrigger>
          <TabsTrigger value="badges" className="data-[state=active]:bg-black/50 data-[state=active]:text-amber font-mono text-xs">ACCOLADES</TabsTrigger>
          <TabsTrigger value="messaging" className="data-[state=active]:bg-black/50 data-[state=active]:text-phosphor font-mono text-xs">MESSAGING</TabsTrigger>
        </TabsList>
        
        {/* Identities Tab */}
        <TabsContent value="identities" className="space-y-4 p-2">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Secure Codename Protocol</h3>
            <Button onClick={handleCreateIdentity} disabled={isLoading} variant="outline" className="font-mono text-sm border-amber text-amber hover:bg-amber hover:text-black">
              <span className="mr-2">⊕</span> Generate Codename
            </Button>
          </div>
          
          <div className="bg-black/20 p-4 border border-amber/20 rounded-md mb-4">
            <h4 className="text-amber font-mono text-sm mb-2">SECURITY ADVISORY: CODENAME IMPORTANCE</h4>
            <p className="text-xs text-static mb-2">
              Your CODENAME establishes a cryptographic identity that cannot be traced back to you. This enables:
            </p>
            <ul className="list-disc list-inside text-xs text-static space-y-1 ml-2">
              <li>Complete deniability of field operations</li>
              <li>Zero-knowledge verification of mission engagement</li>
              <li>Cryptographic proof of task completion without revealing your identity</li>
              <li>Anonymous participation in secure communications channels</li>
            </ul>
          </div>
          
          {identities.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-static-dark/30 rounded-md">
              <VoynichGlyph symbol="ℵ" color="amber" size="lg" />
              <div className="mt-4 text-static">
                No cryptographic identity detected. Generate a CODENAME to establish your secure presence.
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {identities.map((identity) => (
                <Card key={identity.id} className="overflow-hidden border border-phosphor/20 bg-black/30">
                  <CardHeader className="p-4 pb-0">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-base font-mono text-phosphor">
                        <span className="text-static-dark mr-2">CODENAME:</span> 
                        {(() => {
                          // Find the team member with this identity's userId
                          const teamMember = teamMembers.find(tm => tm.userId === identity.userId);
                          
                          // Explicitly check for codeName property and provide fallback
                          const codeName = teamMember && 'codeName' in teamMember ? 
                            teamMember.codeName : 
                            `SIGMA-${identity.id.toString().padStart(4, '0')}`;
                          
                          return codeName;
                        })()}
                      </CardTitle>
                      <Badge variant={identity.enabled ? "default" : "outline"} className="bg-phosphor text-black">
                        {identity.enabled ? "ACTIVE" : "DISABLED"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="text-xs font-mono overflow-hidden text-ellipsis">
                      <div className="flex flex-col gap-1">
                        <div className="text-static-dark">CRYPTOGRAPHIC SIGNATURE:</div>
                        <div className="bg-black/40 p-2 rounded overflow-x-auto text-phosphor">
                          {identity.identityCommitment.substring(0, 12)}...{identity.identityCommitment.substring(identity.identityCommitment.length - 12)}
                        </div>
                      </div>
                      <div className="mt-3 text-static-dark flex justify-between items-center">
                        <span>Established: {new Date(identity.createdAt).toLocaleDateString()}</span>
                        <span className="text-phosphor">AUTHENTICATED</span>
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
          <h3 className="text-lg font-semibold">Secure Field Engagement Protocols</h3>
          
          {rituals.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-static-dark/30 rounded-md">
              <VoynichGlyph symbol="⊗" color="static" size="lg" />
              <div className="mt-4 text-static">
                No active field protocols detected. Operations will be assigned when available.
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {rituals.map((ritual) => {
                const group = groups.find(g => g.id === ritual.groupId);
                
                return (
                  <Card key={ritual.id} className="border border-amber/20 bg-black/20">
                    <CardHeader className="p-4 pb-2">
                      <div className="flex justify-between items-center">
                        <CardTitle className="text-amber font-mono text-base">
                          PROTOCOL: {ritual.name}
                        </CardTitle>
                        <Badge className="bg-amber text-black font-mono text-xs">
                          {ritual.status === "ACTIVE" ? "LIVE" : ritual.status}
                        </Badge>
                      </div>
                      <CardDescription className="text-static-dark font-mono text-xs">
                        OPERATIONAL GROUP: {group?.name || "CLASSIFIED"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 pt-2">
                      <p className="text-static text-sm">{ritual.description}</p>
                      <div className="grid grid-cols-2 gap-2 mt-3 text-xs font-mono">
                        <div className="text-static-dark">
                          COMMENCED: <span className="text-static">{new Date(ritual.startDate).toLocaleDateString()}</span>
                        </div>
                        <div className="text-static-dark">
                          CONCLUDES: <span className="text-static">{ritual.endDate ? new Date(ritual.endDate).toLocaleDateString() : "ONGOING"}</span>
                        </div>
                      </div>
                      <div className="mt-4 p-4 bg-black/40 rounded-md border border-static-dark/20">
                        <p className="text-phosphor text-xs font-mono mb-2">VERIFICATION DIRECTIVES:</p>
                        <p className="text-static text-xs">{ritual.verificationInstruction || "Complete field operation according to protocol. Your presence will be verified anonymously."}</p>
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 pt-0">
                      <div className="w-full space-y-2">
                        <p className="text-xs font-mono text-amber">SELECT CODENAME FOR ANONYMOUS VERIFICATION:</p>
                        <div className="flex flex-wrap gap-2">
                          {identities.length === 0 ? (
                            <div className="w-full text-center p-3 border border-dashed border-amber/30 rounded-md">
                              <p className="text-sm text-amber">Generate a CODENAME first to enable anonymous verification</p>
                            </div>
                          ) : (
                            identities.map((identity) => (
                              <Button
                                key={identity.id}
                                variant="outline"
                                size="sm"
                                onClick={() => handleGenerateProof(identity.id, ritual.id)}
                                disabled={!identity.enabled || isLoading}
                                className="border-phosphor text-phosphor hover:bg-phosphor hover:text-black font-mono"
                              >
                                {(() => {
                                  // Find the team member with this identity's userId
                                  const teamMember = teamMembers.find(tm => tm.userId === identity.userId);
                                  // Explicitly check for codeName property and provide fallback
                                  const codeName = teamMember && 'codeName' in teamMember ? 
                                    teamMember.codeName : 
                                    `SIGMA-${identity.id.toString().padStart(4, '0')}`;
                                  
                                  return codeName;
                                })()}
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
          <h3 className="text-lg font-semibold">Cryptographic Presence Verification</h3>
          <div className="bg-black/20 p-6 rounded-lg border border-phosphor/20">
            <div className="grid place-items-center mb-6">
              <VoynichGlyph symbol="∞" color="phosphor" size="lg" />
            </div>
            <div className="text-center space-y-4">
              <h4 className="text-phosphor font-mono text-lg">ZERO-KNOWLEDGE PROTOCOL</h4>
              <p className="text-static text-sm">
                Your CODENAME enables verification without identification. The system can cryptographically 
                verify your presence and actions without revealing which agent you are.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="bg-black/30 p-3 rounded border border-static-dark/30">
                  <h5 className="text-amber font-mono text-xs mb-2">CRYPTOGRAPHIC VERIFICATION</h5>
                  <p className="text-static-dark text-xs">Records only that a valid operator completed an operation - never which specific operator.</p>
                </div>
                <div className="bg-black/30 p-3 rounded border border-static-dark/30">
                  <h5 className="text-amber font-mono text-xs mb-2">SECURE DENIABILITY</h5>
                  <p className="text-static-dark text-xs">No outside entity can connect your actions to your identity, even with complete access to system records.</p>
                </div>
              </div>
            </div>
          </div>
          <div className="text-center p-4 bg-black/10 border border-phosphor/10 rounded-lg">
            <p className="text-phosphor text-xs font-mono">
              TO SUBMIT VERIFICATION: SELECT AN ACTIVE FIELD PROTOCOL FROM THE "PROTOCOLS" TAB
            </p>
          </div>
        </TabsContent>
        
        {/* Badges Tab */}
        <TabsContent value="badges" className="space-y-4 p-2">
          <h3 className="text-lg font-semibold">Secured Achievement Records</h3>
          
          {badges.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-static-dark/30 rounded-md">
              <VoynichGlyph symbol="◊" color="static" size="lg" />
              <div className="mt-4 text-static">
                No classified achievements on record. Complete field protocols to earn verification badges.
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {awards.map((award) => {
                const badge = badges.find(b => b.id === award.badgeId);
                if (!badge) return null;
                
                return (
                  <Card key={award.id} className="border border-amber/20 bg-black/20 overflow-hidden">
                    <CardHeader className="p-4 pb-2 bg-black/40">
                      <div className="flex justify-between items-center">
                        <CardTitle className="text-amber font-mono text-base">{badge.name}</CardTitle>
                        <Badge variant={award.publiclyVisible ? "default" : "outline"} className={award.publiclyVisible ? "bg-phosphor text-black" : "text-static-dark border-static-dark"}>
                          {award.publiclyVisible ? "DECLASSIFIED" : "CLASSIFIED"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-3">
                      <p className="text-static text-sm">{badge.description}</p>
                      <div className="mt-3 text-xs font-mono grid grid-cols-2 gap-2">
                        <div className="text-static-dark">
                          VERIFIED: <span className="text-static">{award.proofCount} TIME{award.proofCount !== 1 ? 'S' : ''}</span>
                        </div>
                        <div className="text-static-dark">
                          ISSUED: <span className="text-static">{new Date(award.awardedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 pt-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleBadgeVisibility(award.id, !award.publiclyVisible)}
                        className={award.publiclyVisible 
                          ? "border-static-dark text-static-dark hover:bg-static-dark hover:text-black" 
                          : "border-phosphor text-phosphor hover:bg-phosphor hover:text-black"}
                      >
                        <span className="font-mono text-xs">{award.publiclyVisible ? "CLASSIFY" : "DECLASSIFY"}</span>
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
        
        {/* Encrypted Messaging Tab */}
        <TabsContent value="messaging" className="space-y-4 p-2">
          <h3 className="text-lg font-semibold">Cryptographically Secure Messaging</h3>
          
          <div className="bg-black/20 p-4 border border-phosphor/20 rounded-md mb-4">
            <h4 className="text-phosphor font-mono text-sm mb-2">SECURE MESSAGING PROTOCOL</h4>
            <p className="text-xs text-static mb-2">
              This encrypted channel allows communication between agents with zero knowledge of sender identity.
              All messages are protected with end-to-end encryption and zero-knowledge proofs.
            </p>
            <ul className="list-disc list-inside text-xs text-static space-y-1 ml-2">
              <li>Messages are cryptographically secured and cannot be traced to your true identity</li>
              <li>Only members of the selected group with valid cryptographic proofs can access messages</li>
              <li>No records of message metadata are stored in permanent databases</li>
            </ul>
          </div>
          
          {identities.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-static-dark/30 rounded-md">
              <VoynichGlyph symbol="ℵ" color="amber" size="lg" />
              <div className="mt-4 text-static">
                No cryptographic identity detected. Generate a CODENAME first to engage in secure messaging.
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-mono text-static">SELECT YOUR CODENAME:</label>
                  <select 
                    className="w-full bg-black/40 border border-phosphor/30 rounded p-2 text-phosphor"
                    disabled={identities.length === 0 || isLoading}
                    value={selectedIdentityId}
                    onChange={(e) => setSelectedIdentityId(Number(e.target.value))}
                  >
                    <option value="">Select a codename...</option>
                    {identities.map(identity => (
                      <option key={identity.id} value={identity.id}>
                        {(() => {
                          const teamMember = teamMembers.find(tm => tm.userId === identity.userId);
                          // Explicitly check for codeName property and provide fallback
                          const codeName = teamMember && 'codeName' in teamMember ? 
                            teamMember.codeName : 
                            `SIGMA-${identity.id.toString().padStart(4, '0')}`;
                          
                          return codeName;
                        })()}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-mono text-static">SELECT TARGET GROUP:</label>
                  <select 
                    className="w-full bg-black/40 border border-phosphor/30 rounded p-2 text-phosphor"
                    disabled={groups.length === 0 || isLoading}
                    value={selectedGroupId || ''}
                    onChange={(e) => setSelectedGroupId(e.target.value ? Number(e.target.value) : null)}
                  >
                    <option value="">Select a group...</option>
                    {groups.map(group => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              {/* Message display area */}
              <div className="bg-black/30 border border-static-dark/30 rounded-md h-64 overflow-y-auto p-3">
                <div className="flex flex-col space-y-2">
                  {connectionError ? (
                    <div className="bg-red-900/30 border border-red-800/50 text-red-400 p-2 rounded text-xs font-mono text-center">
                      {connectionError}
                      <div className="mt-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="border-amber text-amber text-xs hover:bg-amber hover:text-black"
                          onClick={() => {
                            setConnectionError(null);
                            // Attempt to reconnect by refreshing data
                            refetchMessages();
                          }}
                        >
                          RETRY CONNECTION
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-xs text-static-dark py-2">
                      {messages.length === 0 
                        ? "---- SECURE COMMUNICATIONS CHANNEL READY ----" 
                        : "---- SECURE COMMUNICATIONS CHANNEL ESTABLISHED ----"}
                    </div>
                  )}
                  
                  {messages.length === 0 && !selectedGroupId ? (
                    <div className="text-center text-xs text-static-dark py-4">
                      Select a codename and a target group to begin secure communications
                    </div>
                  ) : messages.length === 0 && selectedGroupId ? (
                    <div className="text-center text-xs text-static-dark py-4">
                      No encrypted communications have been recorded for this channel
                    </div>
                  ) : (
                    messages.map((message, index) => {
                      // Determine if the message is from the current user or another agent
                      const isSentByCurrentIdentity = message.senderId === selectedIdentityId;
                      const senderName = isSentByCurrentIdentity 
                        ? "YOU" 
                        : message.senderCodename || `AGENT-${message.senderId.toString().padStart(4, '0')}`;
                      
                      return (
                        <div 
                          key={index} 
                          className={`${isSentByCurrentIdentity ? "ml-auto bg-phosphor/20 text-phosphor" : "mr-auto bg-black/50 text-amber"} max-w-[80%] p-2 rounded text-xs font-mono`}
                        >
                          <div className="text-static-dark text-[10px] mb-1">
                            {senderName} • {new Date(message.timestamp || message.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </div>
                          {message.content || message.decryptedContent || message.encryptedContent}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
              
              {/* Message input */}
              <div className="flex space-x-2">
                <input
                  type="text"
                  placeholder="Enter encrypted message..."
                  className="flex-grow bg-black/40 border border-phosphor/30 rounded p-2 text-phosphor"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  disabled={!selectedIdentityId || !selectedGroupId || isLoading}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && messageInput.trim()) {
                      handleSendMessage();
                    }
                  }}
                />
                <Button 
                  variant="outline" 
                  className="border-phosphor text-phosphor hover:bg-phosphor hover:text-black"
                  disabled={!messageInput.trim() || !selectedIdentityId || !selectedGroupId || isLoading}
                  onClick={handleSendMessage}
                >
                  TRANSMIT
                </Button>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
}