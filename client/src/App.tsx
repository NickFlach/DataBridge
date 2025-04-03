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
  
  useEffect(() => {
    // This checks if we have user data in sessionStorage
    const sessionUser = sessionStorage.getItem('auth_user');
    
    if (sessionUser && !isAuthenticated) {
      try {
        const userData = JSON.parse(sessionUser);
        // Update the auth context with the user data from sessionStorage
        setUser?.(userData);
        setIsAuthenticated?.(true);
      } catch (error) {
        // If there's an error parsing the JSON, remove the invalid data
        sessionStorage.removeItem('auth_user');
      }
    }
    
    // Verify with the server that the session is still valid
    const verifyAuth = async () => {
      try {
        const response = await fetch('/api/auth/check', {
          credentials: 'include'
        });
        
        if (!response.ok) {
          // If server says session is invalid, clear auth state
          sessionStorage.removeItem('auth_user');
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
  }, [isAuthenticated, setIsAuthenticated, setUser]);
  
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
