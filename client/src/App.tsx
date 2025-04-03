import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import TeamManagement from "@/pages/TeamManagement";
import AuthScreen from "./components/AuthScreen";
import { useState, useEffect } from "react";

// Simpler Router with direct auth check
function Router() {
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Direct auth check without context
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/check', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          const isAuthenticated = !!data.authenticated;
          setAuthenticated(isAuthenticated);
          console.log("Auth check complete, authenticated:", isAuthenticated);
        } else {
          setAuthenticated(false);
          console.log("Auth check failed, setting authenticated to false");
        }
      } catch (error) {
        console.error("Error checking authentication:", error);
        setAuthenticated(false);
      } finally {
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
  if (!authenticated) {
    console.log("Rendering AuthScreen because authenticated =", authenticated);
    return <AuthScreen />;
  }

  // If authenticated, show the app routes
  console.log("Rendering Dashboard/routes because authenticated =", authenticated);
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
