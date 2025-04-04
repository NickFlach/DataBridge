import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import TeamManagement from "@/pages/TeamManagement";
import AuthScreen from "./components/AuthScreen";
import AgentCommandLine from "./components/AgentCommandLine";
import { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { WebSocketProvider } from "./context/WebSocketContext";

// Router component using the AuthContext
function Router() {
  const { isAuthenticated, user, setUser, setIsAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  
  // Use the AuthContext to check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/check', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.authenticated && data.user) {
            console.log("Auth check successful, user:", data.user);
            // Update AuthContext with user data from server
            setUser && setUser(data.user);
            setIsAuthenticated && setIsAuthenticated(true);
          } else {
            console.log("Auth check returned unauthenticated");
            setUser && setUser(null);
            setIsAuthenticated && setIsAuthenticated(false);
          }
        } else {
          console.log("Auth check failed with status:", response.status);
          setUser && setUser(null);
          setIsAuthenticated && setIsAuthenticated(false);
        }
      } catch (error) {
        console.error("Error checking authentication:", error);
        setUser && setUser(null);
        setIsAuthenticated && setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    
    checkAuth();
  }, [setUser, setIsAuthenticated]);
  
  // Show loading screen while checking auth
  if (loading) {
    return (
      <div className="h-screen w-screen bg-obsidian flex items-center justify-center">
        <div className="text-phosphor animate-pulse">Loading...</div>
      </div>
    );
  }

  // If not authenticated, show login screen
  if (!isAuthenticated) {
    console.log("Rendering AuthScreen, not authenticated");
    return <AuthScreen />;
  }

  // If authenticated, show the app routes with user data available
  console.log("Rendering app routes, authenticated as:", user?.username, "with role:", user?.role);
  return (
    <>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/team" component={TeamManagement} />
        <Route component={NotFound} />
      </Switch>
      {/* Nigel Agent is available on all authenticated pages */}
      <AgentCommandLine />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <WebSocketProvider>
          <Router />
          <Toaster />
        </WebSocketProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
