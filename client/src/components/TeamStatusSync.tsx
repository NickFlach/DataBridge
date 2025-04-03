import { motion } from "framer-motion";
import { useLocation, Link } from "wouter";
import { useTeamStatus } from "@/hooks/useTeamStatus";
import VoynichGlyph from "./VoynichGlyph";
import { TeamMember } from "@/types";

const TeamStatusSync = () => {
  const { teamMembers = [] as TeamMember[], isLoading } = useTeamStatus();
  const [, setLocation] = useLocation();
  
  // Ensure teamMembers is always an array to prevent type errors
  const membersList: TeamMember[] = Array.isArray(teamMembers) ? teamMembers : [];
  
  const activeTeamMembers = membersList.filter((member: TeamMember) => member.status === "active");
  const focusedTeamMembers = membersList.filter((member: TeamMember) => member.status === "focused");

  return (
    <motion.div 
      className="col-span-12 lg:col-span-3 bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden flex flex-col"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <div className="p-3 border-b border-obsidian flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <VoynichGlyph symbol="⟁" color="phosphor" />
          <h2 className="text-phosphor font-alien text-sm">TEAM STATUS SYNC</h2>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-static-dark text-xs font-mono">
            {isLoading ? "SYNCING..." : `${membersList.length} OPERATOR${membersList.length !== 1 ? 'S' : ''}`}
          </span>
          <button 
            onClick={() => setLocation('/team')}
            className="text-phosphor text-xs hover:text-static hover:underline transition cursor-pointer border-none bg-transparent p-0 m-0"
          >
            MANAGE →
          </button>
        </div>
      </div>
      
      <div className="p-3 flex-grow overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <div className="w-6 h-6 border-2 border-phosphor border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <div className="text-xs font-mono text-static mb-2">IN THE FIELD</div>
              <div className="space-y-2">
                {activeTeamMembers.length === 0 ? (
                  <div className="text-xs text-static-dark text-center py-2">NO ACTIVE OPERATORS</div>
                ) : (
                  activeTeamMembers.map((member: TeamMember) => (
                    <div key={member.id} className="flex items-center justify-between p-2 bg-obsidian rounded-sm">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-full bg-obsidian-dark flex items-center justify-center overflow-hidden">
                          <span className={`text-${member.color} text-xs`}>{member.initials}</span>
                        </div>
                        <div>
                          <div className="text-xs font-mono text-static">{member.username}</div>
                          <div className="text-xs font-mono text-static-dark">{member.role}</div>
                        </div>
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-phosphor rounded-full relative">
                          <div className="absolute inset-0 bg-phosphor rounded-full animate-ping-subtle opacity-75"></div>
                        </div>
                        <span className="ml-2 text-xs font-mono text-phosphor">ACTIVE</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div>
              <div className="text-xs font-mono text-static mb-2">DEEP IN RECON</div>
              <div className="space-y-2">
                {focusedTeamMembers.length === 0 ? (
                  <div className="text-xs text-static-dark text-center py-2">NO FOCUSED OPERATORS</div>
                ) : (
                  focusedTeamMembers.map((member: TeamMember) => (
                    <div key={member.id} className="flex items-center justify-between p-2 bg-obsidian rounded-sm">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-full bg-obsidian-dark flex items-center justify-center overflow-hidden">
                          <span className="text-static-dark text-xs">{member.initials}</span>
                        </div>
                        <div>
                          <div className="text-xs font-mono text-static">{member.username}</div>
                          <div className="text-xs font-mono text-static-dark">{member.role}</div>
                        </div>
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-amber rounded-full"></div>
                        <span className="ml-2 text-xs font-mono text-amber">FOCUSED</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
};

export default TeamStatusSync;
