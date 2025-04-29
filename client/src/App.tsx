import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import TeamManagement from "@/pages/TeamManagement";
import EngagementVerification from "@/pages/EngagementVerification";
import SecurityMonitoring from "@/pages/SecurityMonitoring";
import WebSocketTest from "@/pages/websocket-test";
// Import Project Management pages
import { 
  PortfolioDashboard,
  Projects,
  ProjectDetail,
  Resources,
  ERPIntegrations
} from "@/pages/project-management";
// Import Estimation & Sales pages
import {
  EstimationDashboard,
  Estimations,
  EstimationDetail,
  NewEstimation,
  ERPIntegration
} from "@/pages/estimation-sales";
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
            // Update AuthContext with user data from server
            setUser && setUser(data.user);
            setIsAuthenticated && setIsAuthenticated(true);
          } else {
            setUser && setUser(null);
            setIsAuthenticated && setIsAuthenticated(false);
          }
        } else {
          setUser && setUser(null);
          setIsAuthenticated && setIsAuthenticated(false);
        }
      } catch (error) {
        console.error("Error checking authentication");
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
    return <AuthScreen />;
  }

  // If authenticated, show the app routes with user data available
  return (
    <>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/team" component={TeamManagement} />
        <Route path="/engagement" component={EngagementVerification} />
        <Route path="/security" component={SecurityMonitoring} />
        <Route path="/websocket-test" component={WebSocketTest} />
        
        {/* Project Management Routes */}
        <Route path="/project-management" component={PortfolioDashboard} />
        <Route path="/project-management/portfolio" component={PortfolioDashboard} />
        <Route path="/project-management/projects" component={Projects} />
        <Route path="/project-management/projects/:id" component={ProjectDetail} />
        <Route path="/project-management/resources" component={Resources} />
        <Route path="/project-management/erp" component={ERPIntegrations} />
        
        {/* Estimation & Sales Routes */}
        <Route path="/estimation-sales" component={EstimationDashboard} />
        <Route path="/estimation-sales/estimations" component={Estimations} />
        <Route path="/estimation-sales/estimations/new" component={NewEstimation} />
        <Route path="/estimation-sales/estimations/:id" component={EstimationDetail} />
        <Route path="/estimation-sales/erp" component={ERPIntegration} />
        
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
