import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { connectWebSocket, subscribeToMessages, disconnectWebSocket } from "@/lib/websocket";

// Define types for our security logs
interface SecurityLogEntry {
  timestamp: string;
  accessCodeMasked: string;
  ipAddress: string;
  userAgent?: string;
  threatScore?: number;
  patternAnalysis?: string;
  fingerprint?: string;
  geoLocation?: {
    country?: string;
    region?: string;
    city?: string;
  };
}

// Updated to use AuthContext with AI-powered security monitoring
const AuthScreen = () => {
  const { toast } = useToast();
  const { login } = useAuth();
  const [accessCode, setAccessCode] = useState("");
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState("");
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [securityLogs, setSecurityLogs] = useState<SecurityLogEntry[]>([]);
  const [showSecurityConsole, setShowSecurityConsole] = useState(false);
  const securityConsoleRef = useRef<HTMLDivElement>(null);
  
  // WebSocket connection for real-time security updates
  useEffect(() => {
    // Connect to WebSocket for real-time security logs
    connectWebSocket();
    
    // Subscribe to security messages
    const unsubscribe = subscribeToMessages((message) => {
      if (message && message.type === 'security' && message.action === 'failedLogins') {
        // Update security logs
        setSecurityLogs(message.data || []);
        
        // Automatically scroll to bottom of security console
        if (securityConsoleRef.current) {
          securityConsoleRef.current.scrollTop = securityConsoleRef.current.scrollHeight;
        }
      }
    });
    
    // Clean up WebSocket connection on unmount
    return () => {
      unsubscribe();
      disconnectWebSocket();
    };
  }, []);
  
  const handleAuthenticate = async () => {
    if (!accessCode.trim()) {
      setError("Access code is required");
      return;
    }

    setIsAuthenticating(true);
    setError("");

    try {
      // Use the login method from AuthContext
      await login(accessCode);
      
      // Reset login attempts on successful login
      setLoginAttempts(0);
      setShowSecurityConsole(false);
      
      // No need to reload - AuthContext will handle state updates
    } catch (error) {
      console.error("Login error:", error);
      const errorMessage = error instanceof Error ? error.message : "Authentication failed";
      setError(errorMessage);
      
      // Increment failed login attempts
      const newAttemptCount = loginAttempts + 1;
      setLoginAttempts(newAttemptCount);
      
      // Show security console after specific number of failed attempts
      if (newAttemptCount >= 3) {
        setShowSecurityConsole(true);
      }
      
      toast({
        title: "Authentication failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleAuthenticate();
    }
  };
  
  // Format timestamp for display
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      + ' ' + date.toLocaleDateString([], { month: '2-digit', day: '2-digit', year: 'numeric' });
  };
  
  // Get threat level class based on score
  const getThreatLevelClass = (score?: number) => {
    if (!score) return 'text-static';
    if (score > 70) return 'text-danger animate-pulse';
    if (score > 40) return 'text-amber';
    return 'text-static';
  };
  
  return (
    <motion.div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="w-full max-w-md p-8 space-y-8 text-center">
        <motion.div 
          className="relative mx-auto w-24 h-24 mb-8"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <div className="absolute inset-0 border-2 border-phosphor opacity-75 rounded-full animate-spin-slow"></div>
          <div className="absolute inset-2 border border-amber opacity-50 rounded-full animate-spin-slow" style={{ animationDirection: "reverse" }}></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-phosphor text-2xl font-alien">ES</span>
          </div>
        </motion.div>
        
        <motion.h1 
          className="text-2xl font-alien tracking-widest text-phosphor"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          ESCO AUTOMATION
        </motion.h1>
        
        <motion.p 
          className="text-sm text-static-dark font-mono tracking-wider"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        >
          COMMAND INTERFACE v2.1.7
        </motion.p>
        
        <motion.div 
          className="mt-10 relative"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.5 }}
        >
          <div className="scan-line"></div>
          <input 
            type="password" 
            placeholder="ENTER ACCESS CODE" 
            className="w-full bg-obsidian-light border-b border-phosphor px-4 py-2 text-phosphor font-mono focus:outline-none focus:border-static" 
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          {error && <p className="text-danger text-xs mt-1 text-left">{error}</p>}
        </motion.div>
        
        <motion.div 
          className="mt-6"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.1, duration: 0.5 }}
        >
          <button 
            onClick={handleAuthenticate}
            disabled={isAuthenticating}
            className="w-full bg-obsidian-light border border-phosphor hover:bg-phosphor hover:bg-opacity-10 px-4 py-2 text-phosphor font-mono transition duration-300 disabled:opacity-50"
          >
            {isAuthenticating ? 'AUTHENTICATING...' : 'AUTHENTICATE'}
          </button>
        </motion.div>
        
        <motion.div 
          className="mt-8 flex justify-center space-x-4"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.3, duration: 0.5 }}
        >
          <div className="text-xs text-amber font-mono">
            <div className="inline-block w-2 h-2 bg-amber rounded-full animate-pulse-slow"></div>
            {' '}SYSTEMS ACTIVE
          </div>
          <div className="text-xs text-static-dark font-mono">
            <div className="inline-block w-2 h-2 bg-static-dark rounded-full"></div>
            {' '}API CONNECTED
          </div>
        </motion.div>
        
        {/* Security Console - Shows after 3 failed attempts */}
        <AnimatePresence>
          {showSecurityConsole && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: 20 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: 20 }}
              transition={{ duration: 0.5 }}
              className="mt-8"
            >
              <div className="border border-danger bg-obsidian-dark p-2 rounded-sm">
                <div className="flex items-center justify-between mb-2 px-2">
                  <div className="text-xs text-danger font-mono uppercase tracking-wider flex items-center">
                    <div className="inline-block w-2 h-2 bg-danger rounded-full animate-pulse mr-2"></div>
                    Security Alert
                  </div>
                  <div className="text-xs text-static-dark font-mono">
                    {securityLogs.length > 0 ? `${securityLogs.length} Intrusion Attempts` : 'Scanning...'}
                  </div>
                </div>

                <div
                  ref={securityConsoleRef}
                  className="bg-obsidian font-mono text-xs overflow-y-auto text-left p-2 h-64 font-mono"
                  style={{ scrollBehavior: 'smooth' }}
                >
                  {securityLogs.length === 0 ? (
                    <div className="text-static-dark">No intrusion attempts detected...</div>
                  ) : (
                    securityLogs.map((log, index) => (
                      <div key={index} className="mb-2 border-b border-obsidian-light pb-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-static">{formatTimestamp(log.timestamp)}</span>
                          <span className={getThreatLevelClass(log.threatScore)}>
                            {log.threatScore ? `Threat: ${log.threatScore}/100` : 'Analysis pending...'}
                          </span>
                        </div>
                        <div className="flex flex-col mt-1">
                          <span className="text-static-dark">Code Attempt: <span className="text-phosphor">{log.accessCodeMasked}</span></span>
                          <span className="text-static-dark">IP: <span className="text-phosphor">{log.ipAddress}</span></span>
                          {log.fingerprint && (
                            <span className="text-static-dark">Fingerprint: <span className="text-phosphor">{log.fingerprint}</span></span>
                          )}
                          {log.patternAnalysis && (
                            <span className="text-amber mt-1">{log.patternAnalysis}</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default AuthScreen;