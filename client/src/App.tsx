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
  const { isAuthenticated, user } = auth;
  const [loading, setLoading] = useState(true);
  
  // Force re-render when these values might change
  const [_, setRenderTrigger] = useState(0);
  
  // Listen for authentication state changes 
  useEffect(() => {
    console.log("Auth state detected in Router:", isAuthenticated);
    
    // Force a re-render after a short delay to ensure all state is updated
    const timer = setTimeout(() => {
      setRenderTrigger(prev => prev + 1);
    }, 100);
    
    return () => clearTimeout(timer);
  }, [isAuthenticated, user]);
  
  // Check initial authentication status
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/check', {
          credentials: 'include'
        });
        
        if (response.ok) {
          console.log("Auth check successful");
        } else {
          console.log("Auth check failed");
        }
        
        // Done checking, regardless of result
        setLoading(false);
      } catch (error) {
        console.error("Error checking authentication:", error);
        setLoading(false);
      }
    };
    
    checkAuth();
  }, []);
  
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
    console.log("Rendering AuthScreen because isAuthenticated =", isAuthenticated);
    return <AuthScreen />;
  }

  // If authenticated, show the app routes
  console.log("Rendering Dashboard/routes because isAuthenticated =", isAuthenticated);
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
