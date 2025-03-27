import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useWebSocket } from '@/lib/websocket';
import { apiRequest } from '@/lib/queryClient';
import { MissionObjective } from '@/types';
import { queryClient } from '@/lib/queryClient';

const MissionObjectives: React.FC = () => {
  const [objectives, setObjectives] = useState<MissionObjective[]>([]);
  const { socket } = useWebSocket();
  
  // Fetch mission objectives
  const { data } = useQuery<MissionObjective[]>({
    queryKey: ['/api/mission/objectives'],
  });
  
  useEffect(() => {
    if (data) {
      setObjectives(data);
    }
  }, [data]);
  
  // Listen for objective updates
  useEffect(() => {
    if (!socket) return;
    
    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.type === 'OBJECTIVE_UPDATE') {
        setObjectives(prev => 
          prev.map(obj => 
            obj.id === data.objective.id ? data.objective : obj
          )
        );
      }
    };
    
    socket.addEventListener('message', handleMessage);
    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket]);
  
  // Add new objective
  const addObjectiveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/mission/objectives', {
        title: 'New Objective',
        description: 'Define mission parameters...',
        progress: 0,
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        level: 1,
        isCompleted: false
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/mission/objectives'] });
    }
  });
  
  const handleAddObjective = () => {
    addObjectiveMutation.mutate();
  };
  
  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    }).toUpperCase();
  };
  
  const getSecurityLevelClass = (level: number) => {
    switch (level) {
      case 1: return 'bg-phosphor-500/20 text-phosphor-500';
      case 2: return 'bg-amber-500/20 text-amber-500';
      case 3: return 'bg-amber-500/20 text-amber-500';
      case 4: return 'bg-danger/20 text-danger';
      default: return 'bg-phosphor-500/20 text-phosphor-500';
    }
  };
  
  const getIconByType = (type: string) => {
    switch (type) {
      case 'security': return 'fa-shield-alt';
      case 'server': return 'fa-server';
      case 'critical': return 'fa-exclamation-triangle';
      default: return 'fa-tasks';
    }
  };
  
  const getIconColorByType = (type: string) => {
    switch (type) {
      case 'critical': return 'text-danger';
      default: return 'text-phosphor-500';
    }
  };
  
  return (
    <div className="panel rounded-lg p-4 h-[calc(45vh-1rem)]">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-phosphor-500 font-mono text-sm uppercase tracking-wider">
          <i className="fas fa-tasks mr-2"></i> Mission Objectives
        </h2>
        <button 
          onClick={handleAddObjective}
          className="text-xs text-phosphor-500 bg-phosphor-500/10 hover:bg-phosphor-500/20 px-2 py-1 rounded transition-colors"
        >
          <i className="fas fa-plus mr-1"></i> NEW
        </button>
      </div>
      
      <div className="space-y-5 pr-2 h-[calc(100%-3rem)] overflow-y-auto">
        {objectives.map((objective) => (
          <div className={`space-y-2 ${objective.isCompleted ? 'opacity-60' : ''}`} key={objective.id}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className={`h-4 w-4 ${getIconColorByType(objective.type)} flex-shrink-0`}>
                  <i className={`fas ${getIconByType(objective.type)}`}></i>
                </div>
                <h3 className={`text-sm text-static-100 font-medium ${objective.isCompleted ? 'line-through' : ''}`}>
                  {objective.title}
                </h3>
              </div>
              <span className={`text-xxs ${getSecurityLevelClass(objective.level)} px-2 py-1 rounded uppercase`}>
                {objective.level === 4 ? 'PRIORITY' : `LEVEL ${objective.level}`}
              </span>
            </div>
            <p className={`text-xs text-static-100/60 pl-6 ${objective.isCompleted ? 'line-through' : ''}`}>
              {objective.description}
            </p>
            <div className="pl-6 space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-xxs text-static-100/40">PROGRESS</span>
                <span className="text-xxs text-static-100/60">{objective.progress}%</span>
              </div>
              <div className="progress-bar rounded-full">
                <div 
                  className={`progress-bar-fill ${objective.type === 'critical' ? 'bg-danger' : ''}`} 
                  style={{ width: `${objective.progress}%` }}
                ></div>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-xxs text-static-100/40">
                  {objective.isCompleted ? 'COMPLETED' : 'DEADLINE'}
                </span>
                <span className={`text-xxs ${
                  objective.isCompleted ? 'text-phosphor-500' : 
                  new Date(objective.deadline) < new Date() ? 'text-danger' : 'text-amber-500'
                }`}>
                  {formatDate(objective.deadline)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MissionObjectives;
