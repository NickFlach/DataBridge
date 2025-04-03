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

  // Check if user is already authenticated on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // First check sessionStorage
        const sessionUser = sessionStorage.getItem('auth_user');
        if (sessionUser) {
          try {
            console.log("AuthContext: Found user data in sessionStorage");
            const userData = JSON.parse(sessionUser);
            setUser(userData);
            setIsAuthenticated(true);
            console.log("AuthContext: User authenticated from sessionStorage", userData);
            return; // Skip server check if we have valid data in sessionStorage
          } catch (e) {
            console.error("AuthContext: Failed to parse user data from sessionStorage", e);
            // Continue with server check if sessionStorage parsing fails
          }
        }
        
        // If not in sessionStorage, check with server
        console.log("AuthContext: Checking authentication status with server");
        const response = await fetch('/api/auth/check', {
          credentials: 'include'
        });
        
        console.log("AuthContext: Auth check response", response.status, response.statusText);
        
        if (response.ok) {
          const userData = await response.json();
          console.log("AuthContext: User is authenticated", userData);
          
          // Save to sessionStorage
          sessionStorage.setItem('auth_user', JSON.stringify(userData));
          
          setUser(userData);
          setIsAuthenticated(true);
        } else {
          console.log("AuthContext: User is not authenticated");
          // Clear any stale data in sessionStorage
          sessionStorage.removeItem('auth_user');
        }
      } catch (error) {
        console.error("AuthContext: Auth check error", error);
      }
    };
    
    console.log("AuthContext: Initial auth check");
    checkAuth();
  }, []);

  const login = async (accessCode: string): Promise<void> => {
    console.log("AuthContext: Login function called with access code");
    try {
      console.log("AuthContext: Sending fetch request to /api/auth/login");
      
      // Create a copy of the response we can use multiple times
      const responsePromise = fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ accessCode }),
        credentials: 'include',
      });
      
      // Wait for the response
      const response = await responsePromise;
      
      console.log("AuthContext: Received response", response.status, response.statusText);
      
      // Clone it so we can use it twice if needed
      const responseClone = response.clone();
      
      if (!response.ok) {
        try {
          const errorText = await response.text();
          console.error("AuthContext: Response not OK", errorText);
          
          try {
            const errorData = JSON.parse(errorText);
            throw new Error(errorData.message || 'Authentication failed');
          } catch (jsonError) {
            throw new Error(`Authentication failed with status ${response.status}`);
          }
        } catch (textError) {
          console.error("AuthContext: Error reading response", textError);
          throw new Error(`Authentication failed with status ${response.status}`);
        }
      }
      
      try {
        // Use text first to see what we got
        const userText = await responseClone.text();
        console.log("AuthContext: Raw response", userText);
        
        if (!userText) {
          throw new Error("Empty response from server");
        }
        
        const userData = JSON.parse(userText);
        console.log("AuthContext: Parsed user data", userData);
        
        // Save to sessionStorage for persistence across refreshes
        sessionStorage.setItem('auth_user', JSON.stringify(userData));
        
        // Update state
        setUser(userData);
        setIsAuthenticated(true);
        
        console.log("AuthContext: User authenticated successfully");
        
        toast({
          title: "Authentication successful",
          description: `Welcome, ${userData.username}`,
          variant: "default",
        });
      } catch (parseError) {
        console.error("AuthContext: Failed to parse user data", parseError);
        throw new Error("Authentication failed: Invalid response format");
      }
    } catch (error) {
      console.error("AuthContext: Login error", error);
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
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
    } finally {
      // Clear user data from sessionStorage
      sessionStorage.removeItem('auth_user');
      
      // Update state
      setUser(null);
      setIsAuthenticated(false);
      
      // No need to force reload, the Router component will handle rendering the AuthScreen
      console.log("AuthContext: Logout successful, auth state reset");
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
