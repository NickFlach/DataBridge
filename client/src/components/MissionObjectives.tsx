import { motion } from "framer-motion";
import { useMissionObjectives } from "@/hooks/useMissionObjectives";
import VoynichGlyph from "./VoynichGlyph";
import { Objective } from "@/types";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";

const MissionObjectives = () => {
  const { objectives, isLoading, addObjective } = useMissionObjectives();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newObjective, setNewObjective] = useState({
    description: "",
    priority: "secondary",
    assignedTo: ""
  });
  const { user } = useAuth();

  // Function to determine priority class
  const getPriorityClass = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'primary': return 'bg-amber bg-opacity-20 text-amber';
      case 'secondary': return 'bg-amber bg-opacity-20 text-amber';
      case 'critical': return 'bg-danger bg-opacity-20 text-danger';
      default: return 'bg-amber bg-opacity-20 text-amber';
    }
  };

  // Function to determine progress bar color
  const getProgressColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'primary': return 'bg-phosphor';
      case 'secondary': return 'bg-amber';
      case 'critical': return 'bg-danger';
      default: return 'bg-phosphor';
    }
  };

  return (
    <motion.div 
      className="col-span-12 lg:col-span-3 bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden flex flex-col"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <div className="p-3 border-b border-obsidian flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <VoynichGlyph symbol="☉" color="amber" />
          <h2 className="text-amber font-alien text-sm">MISSION OBJECTIVES</h2>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className="text-static-dark text-xs hover:text-static transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
      
      <div className="p-3 flex-grow overflow-y-auto">
        {showAddForm && (
          <div className="bg-obsidian p-3 rounded-sm mb-4">
            <div className="text-xs font-mono text-amber mb-2">ADD NEW OBJECTIVE</div>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (newObjective.description.trim() && newObjective.assignedTo.trim()) {
                addObjective(newObjective);
                setNewObjective({
                  description: "",
                  priority: "secondary",
                  assignedTo: ""
                });
                setShowAddForm(false);
              }
            }}>
              <div className="mb-2">
                <input
                  type="text"
                  value={newObjective.description}
                  onChange={(e) => setNewObjective({...newObjective, description: e.target.value})}
                  placeholder="Objective description"
                  className="w-full bg-obsidian-dark text-static font-mono text-xs p-2 focus:outline-none border border-obsidian-light focus:border-amber"
                />
              </div>
              <div className="mb-2 flex space-x-2">
                <select
                  value={newObjective.priority}
                  onChange={(e) => setNewObjective({...newObjective, priority: e.target.value})}
                  className="flex-grow bg-obsidian-dark text-static font-mono text-xs p-2 focus:outline-none border border-obsidian-light focus:border-amber"
                >
                  <option value="primary">PRIMARY</option>
                  <option value="secondary">SECONDARY</option>
                  <option value="critical">CRITICAL</option>
                </select>
                <input
                  type="text"
                  value={newObjective.assignedTo}
                  onChange={(e) => setNewObjective({...newObjective, assignedTo: e.target.value})}
                  placeholder="Assigned to"
                  className="flex-grow bg-obsidian-dark text-static font-mono text-xs p-2 focus:outline-none border border-obsidian-light focus:border-amber"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-static-dark text-xs font-mono border border-obsidian-light px-2 py-1 hover:text-static"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="text-amber text-xs font-mono border border-amber px-2 py-1 hover:bg-amber hover:bg-opacity-10"
                >
                  SUBMIT
                </button>
              </div>
            </form>
          </div>
        )}
        
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <div className="w-6 h-6 border-2 border-amber border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : objectives.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-static-dark text-xs">NO ACTIVE OBJECTIVES</p>
          </div>
        ) : (
          <div className="space-y-4">
            {objectives.map((objective: Objective) => (
              <div key={objective.id} className="bg-obsidian p-3 rounded-sm">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="text-xs font-mono text-phosphor">OBJECTIVE #{objective.id}</div>
                    <div className={`text-xs font-mono px-1 ${getPriorityClass(objective.priority)}`}>
                      {objective.priority.toUpperCase()}
                    </div>
                  </div>
                  <div className="text-xs font-mono text-static-dark">{objective.progress}%</div>
                </div>
                <div className="text-xs font-mono text-static mb-3">{objective.description}</div>
                <div className="h-1 w-full bg-obsidian-light">
                  <div 
                    className={`h-full ${getProgressColor(objective.priority)}`} 
                    style={{ width: `${objective.progress}%` }}
                  ></div>
                </div>
                <div className="mt-3 text-xs font-mono text-static-dark">
                  ASSIGNED: <span className="text-static">{objective.assignedTo}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default MissionObjectives;
