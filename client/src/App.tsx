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
  console.log("App: Authentication state:", { isAuthenticated, user });

  // Add a slight delay to ensure state is updated
  const [startRouting, setStartRouting] = useState(false);
  
  // Let's trust the session data unless we explicitly detect an error
  useEffect(() => {
    // Only verify auth if we already have sessionStorage data
    const sessionUser = sessionStorage.getItem('auth_user');
    if (sessionUser) {
      const verifyAuth = async () => {
        try {
          // Try to make an auth check request
          const response = await fetch('/api/auth/check', {
            credentials: 'include'
          });
          
          // If response is OK, update the auth state
          if (response.ok) {
            try {
              const userData = await response.json();
              setUser?.(userData);
              setIsAuthenticated?.(true);
              console.log("App: Auth verified with server");
            } catch (e) {
              console.error("App: Error parsing auth check response", e);
            }
          }
        } catch (e) {
          console.error("App: Error checking auth status", e);
        }
      };
      
      verifyAuth();
    }
  }, []);
  
  // Force the router to use the auth state from sessionStorage if available
  useEffect(() => {
    // Check if we have auth data in sessionStorage
    const sessionUser = sessionStorage.getItem('auth_user');
    if (sessionUser && !isAuthenticated) {
      try {
        const userData = JSON.parse(sessionUser);
        console.log("App: Found user data in sessionStorage:", userData);
        // Update auth context with session data
        setUser?.(userData);
        setIsAuthenticated?.(true);
      } catch (e) {
        console.error("App: Failed to parse user data from sessionStorage", e);
        // Clear invalid session data
        sessionStorage.removeItem('auth_user');
      }
    }

    // Small delay to ensure state is properly synchronized
    const timer = setTimeout(() => {
      setStartRouting(true);
    }, 100);
    
    return () => clearTimeout(timer);
  }, [isAuthenticated, setIsAuthenticated, setUser]);
  
  if (!startRouting) {
    console.log("App: Waiting for authentication state to stabilize...");
    return <div className="h-screen w-screen bg-obsidian flex items-center justify-center">
      <div className="text-phosphor animate-pulse">Loading...</div>
    </div>;
  }

  // We need to check both context state and sessionStorage
  const sessionUser = sessionStorage.getItem('auth_user');
  if (!isAuthenticated || !sessionUser) {
    console.log("App: User is not authenticated, showing AuthScreen");
    // Clear any invalid session data
    if (!isAuthenticated && sessionUser) {
      sessionStorage.removeItem('auth_user');
    }
    return <AuthScreen />;
  }

  console.log("App: User is authenticated, showing routes");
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
