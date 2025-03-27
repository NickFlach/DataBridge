import { Switch, Route } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import Dashboard from "@/pages/Dashboard";
import NotFound from "@/pages/not-found";
import { WebSocketProvider } from "@/lib/websocket";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <WebSocketProvider>
      <div className="min-h-screen bg-obsidian-950 text-static-100 font-mono">
        <Router />
        <Toaster />
      </div>
    </WebSocketProvider>
  );
}

export default App;
