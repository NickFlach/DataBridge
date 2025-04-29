/**
 * Honeypot Activity Panel
 * 
 * This component displays honeypot and security trap activity for the advanced
 * security monitoring interface.
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, Bug, Webhook, UserX, Shield, Terminal, AlertTriangle } from 'lucide-react';

interface HoneypotActivity {
  id?: number;
  timestamp: string;
  threatType: string;
  path: string;
  ipAddress: string;
  userAgent?: string;
  details: string;
  confidence: number;
}

const HoneypotActivityPanel: React.FC = () => {
  // Fetch honeypot activity data
  const { data, isLoading, isError } = useQuery<{ honeypotActivity: HoneypotActivity[] }>({ 
    queryKey: ['/api/security/honeypot-activity'],
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  // Format timestamp for display
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + 
           ' ' + date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Get icon based on threat type
  const getThreatIcon = (type: string) => {
    switch (type) {
      case 'ADMIN_PAGE_ACCESS':
        return <Shield className="h-4 w-4 text-amber" />;
      case 'HONEYPOT_ACCESS':
        return <Bug className="h-4 w-4 text-red-500" />;
      case 'CANARY_TOKEN_TRIGGERED':
        return <Eye className="h-4 w-4 text-purple-500" />;
      case 'CREDENTIAL_HARVESTING':
        return <UserX className="h-4 w-4 text-orange-500" />;
      case 'API_KEY_HARVESTING':
        return <Terminal className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    }
  };

  // Get confidence color based on confidence score
  const getConfidenceColor = (confidence: number) => {
    if (confidence > 0.8) return 'text-red-500';
    if (confidence > 0.5) return 'text-amber';
    return 'text-green-500';
  };

  // Placeholder data if no real data is available yet
  const activities = data?.honeypotActivity || [];
  
  // Show loading state
  if (isLoading) {
    return (
      <Card className="border-amber-800 bg-gradient-to-br from-obsidian-dark to-obsidian">
        <CardHeader>
          <CardTitle className="text-amber flex items-center">
            <Bug className="mr-2 h-5 w-5" />
            Honeypot Activity
          </CardTitle>
          <CardDescription>
            Loading honeypot and security trap activity...
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Show error state
  if (isError) {
    return (
      <Card className="border-amber-800 bg-gradient-to-br from-obsidian-dark to-obsidian">
        <CardHeader>
          <CardTitle className="text-amber flex items-center">
            <Bug className="mr-2 h-5 w-5" />
            Honeypot Activity
          </CardTitle>
          <CardDescription>
            Error loading honeypot activity data
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-amber-800 bg-gradient-to-br from-obsidian-dark to-obsidian">
      <CardHeader>
        <CardTitle className="text-amber flex items-center">
          <Bug className="mr-2 h-5 w-5" />
          Honeypot Activity
        </CardTitle>
        <CardDescription>
          Real-time monitoring of honeypot and security trap access
        </CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-8 text-static-dark">
            <Shield className="h-12 w-12 mx-auto mb-3 text-static-dark/50" />
            <p>No honeypot activity detected yet.</p>
            <p className="text-sm text-static-dark/70 mt-1">
              The system will automatically log any attempts to access honeypot resources.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity, index) => (
              <div 
                key={activity.id || index} 
                className="p-3 rounded bg-obsidian border border-obsidian-light"
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center">
                    {getThreatIcon(activity.threatType)}
                    <Badge className="ml-2 bg-obsidian-light text-static">
                      {activity.threatType.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <span className="text-xs text-static-dark">
                    {formatTimestamp(activity.timestamp)}
                  </span>
                </div>
                
                <p className="text-sm text-static mb-2">{activity.details}</p>
                
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-static-dark">Path: </span>
                    <span className="text-phosphor">{activity.path}</span>
                  </div>
                  <div>
                    <span className="text-static-dark">IP: </span>
                    <span className="text-phosphor">{activity.ipAddress}</span>
                  </div>
                </div>
                
                <div className="mt-2 flex justify-between items-center">
                  <span className="text-xs text-static-dark">Agent: {activity.userAgent?.substring(0, 30)}...</span>
                  <span className={`text-xs font-medium ${getConfidenceColor(activity.confidence)}`}>
                    Confidence: {Math.round(activity.confidence * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default HoneypotActivityPanel;
