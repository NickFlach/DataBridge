import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (accessCode: string) => Promise<void>;
  logout: () => void;
  setUser?: (user: User | null) => void;
  setIsAuthenticated?: (isAuthenticated: boolean) => void;
}

export const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  login: async () => {},
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const { toast } = useToast();

  // Initial auth state from sessionStorage or cookie-based session
  useEffect(() => {
    const checkAuth = async () => {
      // First try to get from sessionStorage
      try {
        const sessionUser = sessionStorage.getItem('auth_user');
        if (sessionUser) {
          const userData = JSON.parse(sessionUser);
          setUser(userData);
          setIsAuthenticated(true);
          return; // Exit if we successfully restored from session storage
        }
      } catch (storageError) {
        console.warn("Error accessing sessionStorage:", storageError);
        // Continue with server check if storage is not available
      }
    
      // If no valid session in storage, check with the server
      await checkAuthStatus();
    };
    
    const checkAuthStatus = async () => {
      try {
        const response = await fetch('/api/auth/check', {
          method: 'GET',
          credentials: 'include'
        });
        
        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          setIsAuthenticated(true);
          
          // Try to save to sessionStorage but don't fail if it doesn't work
          try {
            sessionStorage.setItem('auth_user', JSON.stringify(userData));
          } catch (storageError) {
            console.warn("Could not save auth data to sessionStorage:", storageError);
            // Continue - cookies will handle the session instead
          }
        }
      } catch (error) {
        console.warn("Auth check failed:", error);
        // Not authenticated or server error, will stay logged out
      }
    };
    
    checkAuth();
  }, []);

  const login = async (accessCode: string): Promise<void> => {
    try {
      console.log(`Attempting login with access code (length: ${accessCode.length})`);
      
      // First clear any existing authentication to avoid conflicts
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include',
        });
        console.log('Cleared existing session before login attempt');
      } catch (logoutError) {
        console.warn('Failed to clear existing session, continuing with login', logoutError);
        // Non-fatal, continue with login
      }
      
      // Clear session storage to avoid conflicts
      try {
        sessionStorage.removeItem('auth_user');
      } catch (storageError) {
        console.warn('Failed to clear session storage, continuing with login', storageError);
        // Non-fatal, continue with login
      }
      
      // Add a retry mechanism for more resilience
      let attempts = 0;
      const maxAttempts = 2;
      let lastError: any = null;
      
      while (attempts < maxAttempts) {
        attempts++;
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ accessCode }),
            credentials: 'include',
          });
          
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Authentication failed' }));
            throw new Error(errorData.message || 'Authentication failed');
          }
          
          // Make sure we can parse the JSON response
          const userData = await response.json().catch((err) => {
            console.error("Error parsing JSON from login response:", err);
            throw new Error('Failed to parse authentication response');
          });
          
          console.log('Login successful, received user data:', userData);
          
          // Try to save to sessionStorage but continue even if it fails
          try {
            sessionStorage.setItem('auth_user', JSON.stringify(userData));
          } catch (storageError) {
            console.warn("Could not save to sessionStorage during login");
            // Not fatal - continue with the authentication process
          }
          
          // Update state for local reference, but don't redirect here
          // AuthScreen will handle redirection
          setUser(userData);
          setIsAuthenticated(true);
          
          // Verify session immediately to make sure it was established correctly
          await verifySession();
          
          toast({
            title: "Authentication successful",
            description: `Welcome, ${userData.codeName || 'Agent'}`,
          });
          
          // If we got here, authentication was successful
          return;
        } catch (error) {
          console.error(`Login attempt ${attempts} failed:`, error);
          lastError = error;
          
          // Only retry for network/connection errors
          if (error instanceof TypeError && error.message.includes('network')) {
            console.log(`Retrying login after network error (attempt ${attempts}/${maxAttempts})...`);
            await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second before retry
          } else {
            // For other errors, don't retry
            break;
          }
        }
      }
      
      // If we got here, all attempts failed
      const errorMessage = lastError instanceof Error 
        ? lastError.message 
        : 'Authentication failed after multiple attempts';
      
      toast({
        title: "Authentication failed",
        description: errorMessage,
        variant: "destructive",
      });
      throw lastError;
    } catch (error) {
      console.error("Login error:", error);
      let errorMessage = 'Authentication failed';
      
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (error instanceof DOMException) {
        // Handle storage-related exceptions specifically
        errorMessage = "Browser storage error - please check privacy settings";
      }
      
      toast({
        title: "Authentication failed",
        description: errorMessage,
        variant: "destructive",
      });
      throw error;
    }
  };
  
  // Helper function to verify session is valid
  const verifySession = async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/check', {
        credentials: 'include'
      });
      
      if (!response.ok) {
        return false;
      }
      
      const data = await response.json();
      return data.authenticated === true;
    } catch (error) {
      console.error('Session verification error:', error);
      return false;
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
      // Continue with local logout even if server request fails
    } finally {
      // Try to clear user data from sessionStorage
      try {
        sessionStorage.removeItem('auth_user');
      } catch (storageError) {
        console.warn("Could not clear sessionStorage during logout:", storageError);
        // Not critical - continue with logout process
      }
      
      // Always update state to ensure logout
      setUser(null);
      setIsAuthenticated(false);
      
      toast({
        title: "Logged out",
        description: "You have been logged out successfully",
      });
      
      // Optional: force redirect to login page if needed
      // window.location.pathname = '/';
    }
  };

  return (
    <AuthContext.Provider value={{ 
      isAuthenticated, 
      user, 
      login, 
      logout,
      setUser,
      setIsAuthenticated 
    }}>
      {children}
    </AuthContext.Provider>
  );
};
