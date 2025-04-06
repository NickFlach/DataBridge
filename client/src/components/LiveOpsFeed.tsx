import { useState } from "react";
import { motion } from "framer-motion";
import { useOperationFeed } from "@/hooks/useOperationFeed";
import VoynichGlyph from "./VoynichGlyph";

// Define LogEntry type based on the data we're using
interface LogEntry {
  id?: number;
  operatorName: string;
  operatorInitials: string;
  timestamp: string;
  message: string;
  isAlert: boolean;
}

const LiveOpsFeed = () => {
  const { operationLogs, addOperationLog, isLoading } = useOperationFeed();
  const [newOperation, setNewOperation] = useState("");

  const handleAddOperation = (e: React.FormEvent) => {
    e.preventDefault();
    if (newOperation.trim()) {
      addOperationLog(newOperation);
      setNewOperation("");
    }
  };

  return (
    <motion.div 
      className="bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden flex flex-col"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="p-3 border-b border-obsidian flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <VoynichGlyph symbol="⦿" color="phosphor" />
          <h2 className="text-phosphor font-alien text-sm">LIVE OPS FEED</h2>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-phosphor rounded-full animate-pulse-slow"></div>
          <span className="text-static-dark text-xs font-mono">LIVE</span>
        </div>
      </div>
      
      <div className="overflow-y-auto p-2 flex-grow">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <div className="w-6 h-6 border-2 border-phosphor border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : operationLogs.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-static-dark text-xs">NO OPERATIONS LOGGED</p>
          </div>
        ) : (
          operationLogs.map((entry: LogEntry, index: number) => (
            <div key={entry.id || `entry-${index}`} className="border-b border-obsidian py-2 last:border-0">
              <div className="flex items-start space-x-2">
                <div className="mt-1 w-5 h-5 rounded-full bg-obsidian flex items-center justify-center overflow-hidden flex-shrink-0">
                  <span className={`text-${entry.isAlert ? 'amber' : 'phosphor'} text-xs`}>
                    {entry.isAlert ? 'SYS' : entry.operatorInitials}
                  </span>
                </div>
                <div className="flex-grow">
                  <div className="flex justify-between items-center">
                    <span className={`text-${entry.isAlert ? 'amber' : 'static'} text-xs font-mono`}>
                      {entry.isAlert ? 'SYSTEM ALERT' : entry.operatorName}
                    </span>
                    <span className="text-static-dark text-xs font-mono">{entry.timestamp}</span>
                  </div>
                  <p className={`text-${entry.isAlert ? 'amber' : 'static-dark'} text-xs mt-1`}>
                    {entry.message}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      <form onSubmit={handleAddOperation} className="p-2 border-t border-obsidian flex">
        <input 
          type="text" 
          value={newOperation}
          onChange={(e) => setNewOperation(e.target.value)}
          placeholder="Log new operation..." 
          className="w-full bg-obsidian text-static font-mono text-xs p-2 focus:outline-none border border-obsidian-light focus:border-phosphor transition" 
        />
      </form>
    </motion.div>
  );
};

export default LiveOpsFeed;
