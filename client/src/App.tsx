import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import TeamManagement from "@/pages/TeamManagement";
import { useAuth } from "./context/AuthContext";
import AuthScreen from "./components/AuthScreen";
import { useState, useEffect } from "react";

function Router() {
  const auth = useAuth();
  const { isAuthenticated, user, setUser, setIsAuthenticated } = auth;

  // Add a slight delay to ensure state is updated
  const [isLoading, setIsLoading] = useState(true);
  // Force re-renders when authentication state changes
  const [authState, setAuthState] = useState<number>(0);
  
  // Create observer for authentication state
  useEffect(() => {
    // Force re-render of Router when auth state changes
    const timer = setTimeout(() => {
      setAuthState(prev => prev + 1);
    }, 100);
    
    return () => clearTimeout(timer);
  }, [isAuthenticated, user]);
  
  // Check authentication
  useEffect(() => {
    console.log("Checking authentication, authenticated:", isAuthenticated);
    setIsLoading(true);
    
    // This checks if we have user data in sessionStorage
    try {
      const sessionUser = sessionStorage.getItem('auth_user');
      
      if (sessionUser && !isAuthenticated) {
        try {
          const userData = JSON.parse(sessionUser);
          console.log("Found user in sessionStorage, updating context");
          // Update the auth context with the user data from sessionStorage
          setUser?.(userData);
          setIsAuthenticated?.(true);
        } catch (error) {
          console.warn("Error parsing session data:", error);
          // If there's an error parsing the JSON, remove the invalid data
          try {
            sessionStorage.removeItem('auth_user');
          } catch (e) {
            console.error("Error removing invalid sessionStorage data:", e);
          }
        }
      }
    } catch (e) {
      console.warn("Error reading from sessionStorage:", e);
    }
    
    // Verify with the server that the session is still valid
    const verifyAuth = async () => {
      try {
        console.log("Verifying auth with server...");
        const response = await fetch('/api/auth/check', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const userData = await response.json();
          console.log("Server confirmed authenticated state:", userData);
          
          // Update context with the latest user data from server
          setUser?.(userData);
          setIsAuthenticated?.(true);
          
          // Try to update sessionStorage but don't fail if it doesn't work
          try {
            sessionStorage.setItem('auth_user', JSON.stringify(userData));
          } catch (e) {
            console.warn("Unable to update sessionStorage:", e);
          }
        } else {
          console.log("Server says not authenticated");
          // If server says session is invalid, clear auth state
          try {
            sessionStorage.removeItem('auth_user');
          } catch (e) {
            console.warn("Unable to clear sessionStorage:", e);
          }
          setUser?.(null);
          setIsAuthenticated?.(false);
        }
      } catch (error) {
        // Network error - we'll keep existing session data
        console.error("Network error verifying authentication:", error);
      } finally {
        // Finish loading regardless of result
        setIsLoading(false);
      }
    };
    
    verifyAuth();
  }, [authState, setIsAuthenticated, setUser]);
  
  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-obsidian flex items-center justify-center">
        <div className="text-phosphor animate-pulse">Loading...</div>
      </div>
    );
  }

  // If not authenticated, show login screen
  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  // If authenticated, show the app routes
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/team" component={TeamManagement} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
