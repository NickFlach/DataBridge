import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useTeamStatus } from "@/hooks/useTeamStatus";
import { useWebSocket } from "@/context/WebSocketContext";
import { TeamMember } from "@/types";
import VoynichGlyph from "@/components/VoynichGlyph";
import { Link, useLocation } from "wouter";

const TeamManagement = () => {
  const { user, logout } = useAuth();
  const { teamMembers, isLoading } = useTeamStatus();
  const { connect } = useWebSocket();
  const [, setLocation] = useLocation();
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  
  const handleLogout = () => {
    logout();
    setLocation('/');
  };
  
  // Connect to WebSocket when component mounts
  useEffect(() => {
    connect();
  }, [connect]);

  // Ensure teamMembers is always an array
  const teamMembersArray: TeamMember[] = Array.isArray(teamMembers) ? teamMembers : [];
  
  const filteredMembers = statusFilter 
    ? teamMembersArray.filter((member: TeamMember) => member.status === statusFilter)
    : teamMembersArray;

  const handleSelectMember = (member: TeamMember) => {
    setSelectedMember(member);
  };

  const statusOptions = [
    { value: "active", label: "ACTIVE", color: "phosphor" },
    { value: "focused", label: "FOCUSED", color: "amber" },
    { value: "offline", label: "OFFLINE", color: "static-dark" }
  ];

  return (
    <motion.div 
      className="min-h-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <header className="border-b border-obsidian-light bg-obsidian-dark p-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link href="/" className="flex items-center space-x-3">
            <div className="relative w-8 h-8">
              <div className="absolute inset-0 border border-phosphor opacity-75 rounded-full"></div>
              <div className="absolute inset-1 border border-amber opacity-50 rounded-full"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-phosphor text-xs font-alien">ES</span>
              </div>
            </div>
            <h1 className="text-phosphor font-alien tracking-wide text-lg">ESCO COMMAND</h1>
          </Link>
        </div>
        
        <div className="flex items-center space-x-2 font-mono text-xs">
          <div className="text-static-dark">
            <span className="text-phosphor">USER:</span> <span className="text-amber">{user?.username || 'UNKNOWN'}</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <Link href="/" className="text-static-dark text-xs hover:text-static transition">
            BACK TO DASHBOARD
          </Link>
          <button 
            onClick={handleLogout}
            className="text-static-dark text-xs hover:text-static transition"
          >
            EXIT TO LOGIN
          </button>
        </div>
      </header>
      
      <div className="p-4">
        <div className="flex items-center space-x-3 mb-6">
          <VoynichGlyph symbol="⟁" color="phosphor" size="lg" />
          <h2 className="text-phosphor font-alien text-2xl">TEAM MANAGEMENT</h2>
        </div>
        
        <div className="grid grid-cols-12 gap-4">
          {/* Team List */}
          <div className="col-span-12 lg:col-span-4 bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden">
            <div className="p-3 border-b border-obsidian flex items-center justify-between">
              <h3 className="text-phosphor font-mono text-sm">TEAM ROSTER</h3>
              
              <div className="flex space-x-1">
                <button 
                  onClick={() => setStatusFilter(null)}
                  className={`px-2 py-1 text-xs font-mono rounded-sm ${!statusFilter ? 'bg-phosphor bg-opacity-20 text-phosphor' : 'text-static-dark hover:text-phosphor'}`}
                >
                  ALL
                </button>
                {statusOptions.map(option => (
                  <button 
                    key={option.value}
                    onClick={() => setStatusFilter(option.value)}
                    className={`px-2 py-1 text-xs font-mono rounded-sm ${statusFilter === option.value ? `bg-${option.color} bg-opacity-20 text-${option.color}` : 'text-static-dark hover:text-phosphor'}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="p-3 h-[calc(100vh-240px)] overflow-y-auto">
              {isLoading ? (
                <div className="flex justify-center items-center h-20">
                  <div className="w-6 h-6 border-2 border-phosphor border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredMembers.length === 0 ? (
                    <div className="text-center text-static-dark py-4">
                      NO TEAM MEMBERS FOUND
                    </div>
                  ) : (
                    filteredMembers.map((member: TeamMember) => (
                      <div 
                        key={member.id}
                        onClick={() => handleSelectMember(member)}
                        className={`p-3 border border-obsidian rounded-sm cursor-pointer transition ${selectedMember?.id === member.id ? 'bg-obsidian' : 'bg-obsidian-dark hover:bg-obsidian'}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-9 h-9 rounded-full bg-obsidian-dark flex items-center justify-center overflow-hidden">
                              <span className={`text-${member.color} text-sm`}>{member.initials}</span>
                            </div>
                            <div>
                              <div className="text-sm font-mono text-static">{member.username}</div>
                              <div className="text-xs font-mono text-static-dark">{member.role}</div>
                            </div>
                          </div>
                          
                          <div className="flex items-center">
                            {member.status === "active" && (
                              <>
                                <div className="w-2 h-2 bg-phosphor rounded-full relative">
                                  <div className="absolute inset-0 bg-phosphor rounded-full animate-ping-subtle opacity-75"></div>
                                </div>
                                <span className="ml-2 text-xs font-mono text-phosphor">ACTIVE</span>
                              </>
                            )}
                            {member.status === "focused" && (
                              <>
                                <div className="w-2 h-2 bg-amber rounded-full"></div>
                                <span className="ml-2 text-xs font-mono text-amber">FOCUSED</span>
                              </>
                            )}
                            {member.status === "offline" && (
                              <>
                                <div className="w-2 h-2 bg-static-dark rounded-full"></div>
                                <span className="ml-2 text-xs font-mono text-static-dark">OFFLINE</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
          
          {/* Team Member Details */}
          <div className="col-span-12 lg:col-span-8 bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden">
            <div className="p-3 border-b border-obsidian">
              <h3 className="text-phosphor font-mono text-sm">TEAM MEMBER DETAILS</h3>
            </div>
            
            <div className="p-4">
              {selectedMember ? (
                <div className="space-y-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 rounded-full bg-obsidian-dark flex items-center justify-center overflow-hidden">
                      <span className={`text-${selectedMember.color} text-2xl`}>{selectedMember.initials}</span>
                    </div>
                    <div>
                      <h2 className="text-xl font-mono text-phosphor">{selectedMember.username}</h2>
                      <div className="text-static-dark font-mono">{selectedMember.role}</div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs text-static-dark font-mono">STATUS</label>
                      <div className="flex space-x-2">
                        {statusOptions.map(option => (
                          <button 
                            key={option.value}
                            className={`px-3 py-2 border text-xs font-mono rounded-sm ${selectedMember.status === option.value ? `border-${option.color} text-${option.color}` : 'border-obsidian text-static-dark hover:border-static'}`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs text-static-dark font-mono">LAST ACTIVITY</label>
                      <div className="text-static font-mono">--:--:-- AGO</div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-xs text-static-dark font-mono">ASSIGNED OBJECTIVES</label>
                    <div className="p-3 bg-obsidian rounded-sm border border-obsidian">
                      <div className="text-center text-xs text-static-dark py-2">NO OBJECTIVES ASSIGNED</div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-xs text-static-dark font-mono">COMMUNICATION CHANNEL</label>
                    <div className="flex">
                      <input 
                        type="text" 
                        placeholder="Type a message..." 
                        className="flex-grow bg-obsidian border-b border-obsidian-light p-2 text-static font-mono focus:outline-none focus:border-phosphor"
                      />
                      <button className="bg-obsidian px-4 text-phosphor font-mono hover:bg-phosphor hover:bg-opacity-10 transition">
                        SEND
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3">
                    <button className="px-4 py-2 bg-obsidian text-static-dark font-mono hover:text-static transition">
                      RESET CREDENTIALS
                    </button>
                    <button className="px-4 py-2 bg-obsidian text-amber font-mono hover:bg-amber hover:bg-opacity-10 transition">
                      ASSIGN OBJECTIVE
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[calc(100vh-300px)] text-static-dark">
                  <VoynichGlyph symbol="⟁" color="static" size="lg" />
                  <p className="mt-4 text-center font-mono">SELECT A TEAM MEMBER TO VIEW DETAILS</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default TeamManagement;