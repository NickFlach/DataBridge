import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/context/AuthContext";
import { useWebSocket } from "@/context/WebSocketContext";
import EngagementVerifier from "@/components/EngagementVerifier";
import { Button } from "@/components/ui/button";
import type { User } from "@/types";

const EngagementVerification = () => {
  const { user } = useAuth();
  const { isConnected } = useWebSocket();
  const [, setLocation] = useLocation();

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
          <h1 className="text-phosphor font-alien tracking-wide text-lg">ENGAGEMENT VERIFICATION</h1>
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
          <Button 
            variant="outline"
            onClick={() => setLocation('/')}
            className="text-phosphor text-xs font-mono border border-phosphor px-2 py-1 rounded-sm hover:bg-phosphor hover:bg-opacity-10 transition"
          >
            DASHBOARD
          </Button>
          <Button 
            variant="outline"
            onClick={() => setLocation('/project-management')}
            className="text-phosphor text-xs font-mono border border-phosphor px-2 py-1 rounded-sm hover:bg-phosphor hover:bg-opacity-10 transition"
          >
            PROJECT MANAGEMENT
          </Button>
        </div>
      </header>
      
      {/* Main Content */}
      <div className="p-8">
        <div className="mb-8 max-w-4xl mx-auto">
          <h2 className="text-2xl text-phosphor font-semibold mb-2">Privacy-Respecting Engagement Verification</h2>
          <p className="text-static-dark mb-6">
            This system enables you to cryptographically verify your engagement without revealing sensitive data
            such as location, behavior patterns, or specific time information. Your privacy is protected through
            Zero-Knowledge Proofs that allow verification without surveillance.
          </p>
          
          <div className="bg-obsidian-dark p-4 border border-phosphor border-opacity-20 rounded-md mb-8">
            <h3 className="text-phosphor text-sm mb-2 font-mono uppercase">Privacy Principles</h3>
            <ul className="list-disc pl-6 text-static-dark text-sm space-y-1">
              <li>No GPS tracking or location monitoring</li>
              <li>No behavioral surveillance</li>
              <li>Opt-in consent-powered verification</li>
              <li>Cryptographically secure anonymity</li>
            </ul>
          </div>
        </div>
        
        <EngagementVerifier />
      </div>
    </motion.div>
  );
};

export default EngagementVerification;