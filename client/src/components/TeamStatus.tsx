import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from '@/lib/websocket';
import { TeamMember } from '@/types';

const TeamStatus: React.FC = () => {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const { socket } = useWebSocket();
  
  // Fetch initial team status
  const { data } = useQuery<TeamMember[]>({
    queryKey: ['/api/team/status'],
  });
  
  useEffect(() => {
    if (data) {
      setTeamMembers(data);
    }
  }, [data]);
  
  // Listen for team status updates
  useEffect(() => {
    if (!socket) return;
    
    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.type === 'TEAM_STATUS_UPDATE') {
        const updatedMember = data.member;
        setTeamMembers(prev => 
          prev.map(member => 
            member.id === updatedMember.id ? updatedMember : member
          )
        );
      }
    };
    
    socket.addEventListener('message', handleMessage);
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket]);
  
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'active': return 'status-online';
      case 'deep-recon': return 'status-away';
      case 'offline': return 'status-offline';
      default: return 'status-offline';
    }
  };
  
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active': return 'ACTIVE';
      case 'deep-recon': return 'DEEP RECON';
      case 'offline': return 'OFFLINE';
      default: return 'UNKNOWN';
    }
  };
  
  const getStatusLabelClass = (status: string) => {
    switch (status) {
      case 'active': return 'text-phosphor-500 bg-phosphor-500/10';
      case 'deep-recon': return 'text-amber-500 bg-amber-500/10';
      case 'offline': return 'text-static-100/30 bg-obsidian-700';
      default: return 'text-static-100/30 bg-obsidian-700';
    }
  };
  
  const getTextClass = (status: string) => {
    return status === 'offline' ? 'text-static-100/50' : 'text-static-100';
  };
  
  return (
    <div className="panel rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-phosphor-500 font-mono text-sm uppercase tracking-wider">
          <i className="fas fa-users mr-2"></i> Team Status
        </h2>
        <span className="text-xs text-static-100/40 font-mono">
          {teamMembers.filter(m => m.status === 'active').length} ACTIVE
        </span>
      </div>
      
      <div className="space-y-3">
        {teamMembers.map((member) => (
          <div className="flex items-center justify-between" key={member.id}>
            <div className="flex items-center space-x-3">
              <div className={`h-2 w-2 rounded-full ${getStatusClass(member.status)} ${member.status !== 'offline' ? 'animate-pulse-slow' : ''}`}></div>
              <span className={`text-xs ${getTextClass(member.status)}`}>{member.name}</span>
            </div>
            <span className={`text-xxs ${getStatusLabelClass(member.status)} px-2 py-1 rounded`}>
              {getStatusLabel(member.status)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TeamStatus;
