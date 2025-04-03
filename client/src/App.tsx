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
  
  // Check initial authentication status only on first render
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/check', {
          credentials: 'include'
        });
        
        console.log("Initial auth check complete");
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
