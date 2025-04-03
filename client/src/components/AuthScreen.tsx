import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import AuthRedirect from "./AuthRedirect";

const AuthScreen = () => {
  const { toast } = useToast();
  const auth = useAuth();
  const [accessCode, setAccessCode] = useState("");
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState("");

  const handleAuthenticate = async () => {
    if (!accessCode.trim()) {
      setError("Access code is required");
      return;
    }

    setIsAuthenticating(true);
    setError("");

    try {
      // Use the context's login method - it handles everything including state updates
      await auth.login(accessCode);
      console.log("Login successful via context");
      
      // After successful login, force a full page reload to ensure proper session
      console.log("Reloading page to refresh session state...");
      window.location.href = '/';
    } catch (error) {
      console.error("Login error:", error);
      const errorMessage = error instanceof Error ? error.message : "Authentication failed";
      setError(errorMessage);
      // Toast is already shown by the login method in case of error
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleAuthenticate();
    }
  };
  
  return (
    <>
      {/* This component will redirect to dashboard if authentication is successful */}
      <AuthRedirect />
      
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
            <p className="text-phosphor text-xs mt-1 text-left">Default admin access code: 1234</p>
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
        </div>
      </motion.div>
    </>
  );
};

export default AuthScreen;