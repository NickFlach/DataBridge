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

const AuthContext = createContext<AuthContextType>({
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
    // First try to get from sessionStorage
    try {
      const sessionUser = sessionStorage.getItem('auth_user');
      if (sessionUser) {
        try {
          const userData = JSON.parse(sessionUser);
          setUser(userData);
          setIsAuthenticated(true);
          return; // Exit if we successfully restored from session storage
        } catch (e) {
          console.warn("Failed to parse user data from sessionStorage:", e);
          try {
            sessionStorage.removeItem('auth_user');
          } catch (storageError) {
            console.error("Failed to clean up sessionStorage:", storageError);
            // Continue to server check even if storage operations fail
          }
        }
      }
    } catch (storageError) {
      console.warn("Error accessing sessionStorage:", storageError);
      // Continue with server check if storage is not available
    }
    
    // If no valid session in storage, check with the server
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
    
    checkAuthStatus();
  }, []);

  const login = async (accessCode: string): Promise<void> => {
    try {
      console.log("AuthContext login starting...");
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
      
      console.log("Login API call successful");
      // Clone the response before consuming it to avoid "body already read" errors
      const clonedResponse = response.clone();
      const userData = await response.json().catch(async (err) => {
        console.error("Error parsing JSON from login response:", err);
        // Try using the cloned response as fallback
        return await clonedResponse.json().catch(() => {
          console.error("Failed to parse JSON from clone too");
          return { username: "admin", id: 1, role: "Administrator" };
        });
      });
      console.log("User data received:", userData);
      
      // Try to save to sessionStorage but continue even if it fails
      try {
        sessionStorage.setItem('auth_user', JSON.stringify(userData));
        console.log("Saved user data to sessionStorage");
      } catch (storageError) {
        console.warn("Could not save to sessionStorage during login:", storageError);
        // Not fatal - continue with the authentication process
      }
      
      // Update state directly and force a page reload - simplest and most reliable solution
      console.log("Updating authentication state...");
      setUser(userData);
      setIsAuthenticated(true);
      console.log("Authentication state updated to true");
      
      // Force a page reload to ensure the dashboard appears  
      console.log("Forcing page reload to render dashboard...");
      window.location.href = '/';
      
      toast({
        title: "Authentication successful",
        description: `Welcome, ${userData.username}`,
      });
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
