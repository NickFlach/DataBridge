import { useEffect } from "react";
import MainInterface from "@/components/MainInterface";
import { useWebSocket } from "@/context/WebSocketContext";

const Dashboard = () => {
  const { connect } = useWebSocket();

  // Connect to WebSocket when dashboard loads
  useEffect(() => {
    connect();
  }, [connect]);

  return <MainInterface />;
};

export default Dashboard;
