import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (accessCode: string) => Promise<void>;
  logout: () => void;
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
        const response = await fetch('/api/auth/check', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
          setIsAuthenticated(true);
        }
      } catch (error) {
        // Not authenticated, that's okay
      }
    };
    
    checkAuth();
  }, []);

  const login = async (accessCode: string): Promise<void> => {
    console.log("AuthContext: Login function called with access code");
    try {
      // The server is running on port 5000, not 3000 (default Vite client port)
      console.log("AuthContext: Sending fetch request to /api/auth/login");
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ accessCode }),
        credentials: 'include',
      });

      console.log("AuthContext: Received response", response.status, response.statusText);
      
      if (!response.ok) {
        try {
          const errorData = await response.json();
          console.error("AuthContext: Response not OK", errorData);
          throw new Error(errorData.message || 'Authentication failed');
        } catch (jsonError) {
          console.error("AuthContext: Could not parse error response", jsonError);
          throw new Error(`Authentication failed with status ${response.status}`);
        }
      }

      try {
        const userData = await response.json();
        console.log("AuthContext: Received user data", userData);
        
        setUser(userData);
        setIsAuthenticated(true);
        
        console.log("AuthContext: User authenticated successfully");
        
        toast({
          title: "Authentication successful",
          description: `Welcome, ${userData.username}`,
          variant: "default",
        });
      } catch (jsonError) {
        console.error("AuthContext: Could not parse user data", jsonError);
        throw new Error("Authentication failed: Could not parse user data");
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
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
