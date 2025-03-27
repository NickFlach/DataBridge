import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import { useAuth } from "./context/AuthContext";
import AuthScreen from "./components/AuthScreen";

function Router() {
  const { isAuthenticated, user } = useAuth();
  console.log("App: Authentication state:", { isAuthenticated, user });

  if (!isAuthenticated) {
    console.log("App: User is not authenticated, showing AuthScreen");
    return <AuthScreen />;
  }

  console.log("App: User is authenticated, showing Dashboard");
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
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
