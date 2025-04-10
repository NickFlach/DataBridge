import { useState } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useWebSocket } from "@/context/WebSocketContext";
import LiveOpsFeed from "./LiveOpsFeed";
import SystemVitalSigns from "./SystemVitalSigns";
import TeamStatusSync from "./TeamStatusSync";
import MissionObjectives from "./MissionObjectives";
import EncryptedComms from "./EncryptedComms";
import SituationalMap from "./SituationalMap";
import ClassifiedMode from "./ClassifiedMode";

const MainInterface = () => {
  const { logout, user } = useAuth();
  const { isConnected } = useWebSocket();
  const [, setLocation] = useLocation();
  const [showClassifiedMode, setShowClassifiedMode] = useState(false);

  const toggleClassifiedMode = () => {
    setShowClassifiedMode(!showClassifiedMode);
  };

  const handleLogout = () => {
    logout();
    setLocation('/');
  };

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
          <div className="relative w-8 h-8">
            <div className="absolute inset-0 border border-phosphor opacity-75 rounded-full"></div>
            <div className="absolute inset-1 border border-amber opacity-50 rounded-full"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-phosphor text-xs font-alien">ES</span>
            </div>
          </div>
          <h1 className="text-phosphor font-alien tracking-wide text-lg">ESCO COMMAND</h1>
        </div>
        
        <div className="flex items-center space-x-2 font-mono text-xs">
          <div className="text-static-dark">
            <span className="text-phosphor">SYS:</span> ONLINE
          </div>
          <div className="text-static-dark px-2 border-l border-r border-obsidian-light">
            <span className="text-phosphor">API:</span> {isConnected ? 'CONNECTED' : 'DISCONNECTED'}
          </div>
          <div className="text-static-dark">
            <span className="text-phosphor">USER:</span> <span className="text-amber">{user?.codeName || 'UNKNOWN'}</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setLocation('/team')}
            className="text-phosphor text-xs font-mono border border-phosphor px-2 py-1 rounded-sm hover:bg-phosphor hover:bg-opacity-10 transition"
          >
            TEAM MANAGEMENT
          </button>
          <button 
            onClick={() => setLocation('/project-management')}
            className="text-phosphor text-xs font-mono border border-phosphor px-2 py-1 rounded-sm hover:bg-phosphor hover:bg-opacity-10 transition"
          >
            PROJECT MANAGEMENT
          </button>
          <button 
            onClick={() => setLocation('/engagement')}
            className="text-phosphor text-xs font-mono border border-phosphor px-2 py-1 rounded-sm hover:bg-phosphor hover:bg-opacity-10 transition"
          >
            ENGAGEMENT VERIFICATION
          </button>
          {user?.role === 'Administrator' && (
            <button 
              onClick={() => setLocation('/security')}
              className="text-danger text-xs font-mono border border-danger px-2 py-1 rounded-sm hover:bg-danger hover:bg-opacity-10 transition"
            >
              SECURITY MONITORING
            </button>
          )}
          <button 
            onClick={toggleClassifiedMode}
            className="text-amber text-xs font-mono border border-amber px-2 py-1 rounded-sm hover:bg-amber hover:bg-opacity-10 transition"
          >
            CLASSIFIED MODE
          </button>
          <button 
            onClick={handleLogout}
            className="text-static-dark text-xs hover:text-static transition"
          >
            EXIT
          </button>
        </div>
      </header>
      
      {/* Main Dashboard */}
      <div className="grid grid-cols-12 gap-3 p-3 h-[calc(100vh-64px)] overflow-y-auto">
        {/* Left Column */}
        <div className="col-span-12 lg:col-span-3 grid grid-cols-1 gap-3 auto-rows-min">
          <LiveOpsFeed />
          <TeamStatusSync />
        </div>
        
        {/* Middle Column */}
        <div className="col-span-12 lg:col-span-6 grid grid-cols-1 gap-3 auto-rows-min">
          <SystemVitalSigns />
          <SituationalMap />
          <EncryptedComms />
        </div>
        
        {/* Right Column */}
        <div className="col-span-12 lg:col-span-3 grid grid-cols-1 gap-3 auto-rows-min">
          <MissionObjectives />
        </div>
      </div>

      {/* Classified Mode Overlay */}
      {showClassifiedMode && (
        <ClassifiedMode onClose={toggleClassifiedMode} />
      )}
    </motion.div>
  );
};

export default MainInterface;
