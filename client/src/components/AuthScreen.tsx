import { useState, useCallback, ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";
import MainInterface from "./MainInterface";
import { useLocation } from "wouter";

const AuthScreen = () => {
  const auth = useAuth();
  const { login } = auth;
  const [, setLocation] = useLocation();
  const [accessCode, setAccessCode] = useState("");
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState("");
  const [content, setContent] = useState<ReactNode | null>(null);

  // Force clear any previous session data
  useState(() => {
    console.log("AuthScreen: Forcing session clear");
    sessionStorage.removeItem('auth_user');
    auth.setUser?.(null);
    auth.setIsAuthenticated?.(false);
  });

  const handleAuthenticate = async () => {
    if (!accessCode.trim()) {
      setError("Access code is required");
      return;
    }

    setIsAuthenticating(true);
    setError("");

    try {
      console.log("AuthScreen: Attempting to login with access code:", accessCode);
      
      // Try a direct POST to login
      console.log("AuthScreen: Attempting direct API login...");
      try {
        const directResponse = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ accessCode }),
          credentials: 'include',
        });
        
        console.log("AuthScreen: Direct login response:", directResponse.status, directResponse.statusText);
        
        if (directResponse.ok) {
          try {
            const userData = await directResponse.json();
            console.log("AuthScreen: Direct login success, user data:", userData);
            
            // Manually update auth context
            console.log("AuthScreen: Current auth state:", { isAuthenticated: auth.isAuthenticated, user: auth.user });
            
            // Save to sessionStorage for persistence across refreshes
            sessionStorage.setItem('auth_user', JSON.stringify(userData));
            
            // Set the user data directly in the auth context
            auth.setUser && auth.setUser(userData);
            auth.setIsAuthenticated && auth.setIsAuthenticated(true);
            
            console.log("AuthScreen: Manual auth update completed");
            
            // Render MainInterface directly
            console.log("Auth successful, rendering MainInterface");
            setContent(<MainInterface />);
            
            // Reload the page to ensure all contexts are properly updated
            window.location.href = '/';
          } catch (parseError) {
            console.error("AuthScreen: Error parsing direct login response:", parseError);
            
            // Fall back to context login
            await login(accessCode);
            
            // Render MainInterface directly
            console.log("Auth successful after context login, rendering MainInterface");
            setContent(<MainInterface />);
            
            // Reload the page to ensure all contexts are properly updated
            window.location.href = '/';
          }
        } else {
          const errorText = await directResponse.text();
          console.error("AuthScreen: Direct login failed:", errorText);
          
          setError("Invalid access code");
        }
      } catch (directError) {
        console.error("AuthScreen: Direct login error:", directError);
        
        // Fall back to regular login
        try {
          await login(accessCode);
          console.log("AuthScreen: Regular login succeeded after direct login failed");
          
          // Render MainInterface directly
          console.log("Auth successful after fallback login, rendering MainInterface");
          setContent(<MainInterface />);
          
          // Reload the page to ensure all contexts are properly updated
          window.location.href = '/';
        } catch (loginError) {
          console.error("AuthScreen: Regular login also failed:", loginError);
          setError("Login failed. Please try again.");
        }
      }
    } catch (error) {
      console.error("AuthScreen: Login error:", error);
      const errorMessage = error instanceof Error ? error.message : "Authentication failed";
      setError(errorMessage);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleAuthenticate();
    }
  };

  // If we have content (the user is authenticated), show that
  if (content) {
    return <>{content}</>;
  }
  
  // Otherwise show the login screen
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
          <button 
            onClick={() => {
              fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ accessCode: '1234' }),
                credentials: 'include',
              })
              .then(r => r.json())
              .then(userData => {
                console.log("Quick login succeeded:", userData);
                
                // Save to sessionStorage for persistence across refreshes
                sessionStorage.setItem('auth_user', JSON.stringify(userData));
                
                // Update auth context
                auth.setUser?.(userData);
                auth.setIsAuthenticated?.(true);
                
                // Reload the page
                window.location.href = '/';
              })
              .catch(err => console.error("Quick login failed:", err));
            }}
            className="mt-2 w-full bg-amber bg-opacity-10 border border-amber hover:bg-amber hover:bg-opacity-20 px-4 py-2 text-amber font-mono transition duration-300"
          >
            QUICK LOGIN (USE CODE: 1234)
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
  );
};

export default AuthScreen;
