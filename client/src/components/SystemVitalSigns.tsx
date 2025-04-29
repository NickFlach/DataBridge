import { motion } from "framer-motion";
import { useSystemMetrics } from "@/hooks/useSystemMetrics";
import VoynichGlyph from "./VoynichGlyph";
import { WebSocketStatus } from "./common/WebSocketStatus";
import { useWebSocket } from "@/context/WebSocketContext";

const SystemVitalSigns = () => {
  const { metrics, lastUpdated, isLoading } = useSystemMetrics();
  const { isConnected, isAuthenticated, connect, authenticate } = useWebSocket();

  const formatLastUpdated = () => {
    if (isLoading) return "UPDATING...";
    if (!lastUpdated) return "NOT UPDATED";
    
    const seconds = Math.floor((Date.now() - lastUpdated) / 1000);
    return `UPDATED: ${seconds}s AGO`;
  };

  return (
    <motion.div 
      className="bg-obsidian-light rounded-sm border border-obsidian-light overflow-hidden flex flex-col"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <div className="p-3 border-b border-obsidian flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <VoynichGlyph symbol="⊕" color="amber" />
          <h2 className="text-amber font-alien text-sm">SYSTEM VITAL SIGNS</h2>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-static-dark text-xs font-mono">{formatLastUpdated()}</span>
        </div>
      </div>
      
      <div className="p-4 flex-grow overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <div className="w-6 h-6 border-2 border-amber border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <>
            {/* CPU Usage */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-mono text-static">CPU LOAD</span>
                <span className="text-xs font-mono text-phosphor">{metrics.cpuLoad}%</span>
              </div>
              <div className="relative h-20 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 border border-phosphor rounded-full"></div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 border-4 border-phosphor rounded-full opacity-20"></div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center animate-spin-slow">
                  <div className="w-16 h-16 border-t-2 border-phosphor rounded-full"></div>
                </div>
                <span className="text-phosphor text-lg font-alien relative z-10">{metrics.cpuLoad}%</span>
              </div>
            </div>
            
            {/* API Response Time */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-mono text-static">API RESPONSE</span>
                <span className="text-xs font-mono text-amber">{metrics.apiResponse}ms</span>
              </div>
              <div className="relative h-20 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 border border-amber rounded-full"></div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 border-4 border-amber rounded-full opacity-20"></div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center animate-spin-slow" style={{animationDirection: "reverse"}}>
                  <div className="w-16 h-16 border-t-2 border-amber rounded-full"></div>
                </div>
                <span className="text-amber text-lg font-alien relative z-10">{metrics.apiResponse}ms</span>
              </div>
            </div>
            
            {/* WebSocket Status */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-mono text-static">WEBSOCKET STATUS</span>
                <div className="flex items-center gap-2">
                  {isConnected ? (
                    <div className="flex items-center text-xs font-mono text-phosphor">
                      <div className="w-2 h-2 bg-phosphor rounded-full mr-2 animate-pulse"></div>
                      CONNECTED
                    </div>
                  ) : (
                    <div className="flex items-center text-xs font-mono text-danger">
                      <div className="w-2 h-2 bg-danger rounded-full mr-2"></div>
                      DISCONNECTED
                    </div>
                  )}
                </div>
              </div>
              <div className="bg-obsidian p-3 rounded-sm border border-obsidian-light">
                <div className="flex justify-between mb-2">
                  <span className="text-xs font-mono text-static-dark">CONNECTION</span>
                  <div className={`text-xs font-mono ${isConnected ? 'text-phosphor' : 'text-danger'}`}>
                    {isConnected ? 'ONLINE' : 'OFFLINE'}
                  </div>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-xs font-mono text-static-dark">AUTHENTICATION</span>
                  <div className={`text-xs font-mono ${isAuthenticated ? 'text-phosphor' : 'text-amber'}`}>
                    {isAuthenticated ? 'VERIFIED' : 'PENDING'}
                  </div>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-xs font-mono text-static-dark">ENCRYPTION</span>
                  <div className="text-xs font-mono text-phosphor">ACTIVE</div>
                </div>
                <div className="flex justify-end mt-3">
                  {!isConnected ? (
                    <button
                      onClick={() => connect()}
                      className="text-xs font-mono text-phosphor border border-phosphor px-2 py-1 rounded-sm hover:bg-phosphor hover:bg-opacity-10 transition"
                    >
                      RECONNECT
                    </button>
                  ) : !isAuthenticated ? (
                    <button
                      onClick={() => authenticate()}
                      className="text-xs font-mono text-amber border border-amber px-2 py-1 rounded-sm hover:bg-amber hover:bg-opacity-10 transition"
                    >
                      AUTHENTICATE
                    </button>
                  ) : null}  
                </div>
              </div>
            </div>
            
            {/* Service Health */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-mono text-static">SERVICE HEALTH</span>
                <span className="text-xs font-mono text-phosphor">{metrics.serviceHealth.overall}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(metrics.serviceHealth.services).map(([key, value]) => {
                  // Ensure value is treated as a number
                  const numValue = typeof value === 'number' ? value : 0;
                  return (
                    <div key={key} className="bg-obsidian p-2 rounded-sm border border-obsidian-light">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-mono text-static-dark">{key.toUpperCase()}</span>
                        <div className={`w-2 h-2 ${numValue === 100 ? 'bg-phosphor' : numValue >= 80 ? 'bg-amber' : 'bg-danger'} rounded-full`}></div>
                      </div>
                      <div className="text-right text-xs font-mono text-phosphor">{numValue}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
};

export default SystemVitalSigns;
