import React, { useCallback, useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "../components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/context/WebSocketContext";
import { apiRequest } from "@/lib/queryClient";
import { subscribeToMessages } from "@/lib/websocket";
import { WebSocketStatus } from "@/components/common/WebSocketStatus";
import EncryptedCommunications from "@/components/common/EncryptedCommunications";
import AdvancedSecurityPanel from "@/components/AdvancedSecurityPanel";
import { 
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { LockIcon, ShieldAlertIcon, AlertTriangleIcon, MapPinIcon, Monitor, ClockIcon } from "lucide-react";

// Types for security data
interface FailedLoginAttempt {
  id?: number;
  accessCode: string;
  accessCodeMasked?: string;
  timestamp: string;
  ipAddress: string;
  userAgent?: string;
  headers?: Record<string, string>;
  geoLocation?: {
    country?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
  };
  fingerprint?: string;
  threatScore?: number;
  patternAnalysis?: string;
  blockedStatus?: 'none' | 'temporary' | 'permanent';
}

interface ThreatStats {
  totalAttempts: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  blockedIPs: number;
  uniqueIPs: number;
  lastUpdated: string;
}

const COLORS = ['#FF4842', '#FFC107', '#00AB55', '#1890FF'];

const SecurityMonitoring = () => {
  const { toast } = useToast();
  const { socket, isConnected } = useWebSocket();
  const queryClient = useQueryClient();
  const [selectedAttempt, setSelectedAttempt] = useState<FailedLoginAttempt | null>(null);
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [blockStatus, setBlockStatus] = useState<'none' | 'temporary' | 'permanent'>('none');
  const [stats, setStats] = useState<ThreatStats>({
    totalAttempts: 0,
    highRiskCount: 0,
    mediumRiskCount: 0,
    lowRiskCount: 0,
    blockedIPs: 0,
    uniqueIPs: 0,
    lastUpdated: new Date().toISOString()
  });
  
  // Mutation for updating threat block status
  const updateBlockStatus = useMutation({
    mutationFn: async (data: { ipAddress: string, blockedStatus: 'none' | 'temporary' | 'permanent' }) => {
      return apiRequest('/api/security/threats/block', 'PATCH', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/security/threats'] });
      toast({
        title: "Action Successful",
        description: `IP ${selectedAttempt?.ipAddress} ${blockStatus === 'none' ? 'unblocked' : `blocked (${blockStatus})`}`,
        variant: "default",
      });
      setBlockDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Action Failed",
        description: `Could not ${blockStatus === 'none' ? 'unblock' : 'block'} the IP address: ${error.message}`,
        variant: "destructive",
      });
    }
  });

  // Fetch security threat data
  const { data, isLoading, isError, refetch } = useQuery<{
    threats: FailedLoginAttempt[];
    analytics: ThreatStats;
  }>({
    queryKey: ['/api/security/threats'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });
  
  // Extract threats and analytics from the API response
  // Using useMemo to ensure values are stable between renders
  const securityData = useMemo(() => data?.threats || [], [data?.threats]);
  const apiAnalytics = useMemo(() => data?.analytics, [data?.analytics]);

  // Listen for new security events using WebSocket messages
  useEffect(() => {
    if (!isConnected) return;

    const handleMessage = (data: any) => {
      // Only handle security:failedAttempt events
      if (data.type === 'security:failedAttempt') {
        toast({
          title: "Security Alert",
          description: `Detected login attempt from ${data.data.ipAddress} with threat score: ${data.data.threatScore || 'Unknown'}`,
          variant: "destructive",
        });
        
        // Automatically refresh data when new threat is detected
        refetch();
      }
    };

    // Add our message handler to the WebSocketContext
    const unsubscribe = subscribeToMessages(handleMessage);
    
    return () => {
      // Clean up by unsubscribing
      if (unsubscribe) unsubscribe();
    };
  }, [isConnected, toast, refetch]);

  // Calculate statistics when security data changes
  useEffect(() => {
    if (!securityData) return;
    
    // Use server-provided analytics if available, or calculate locally
    if (apiAnalytics) {
      setStats({
        totalAttempts: apiAnalytics.totalAttempts,
        highRiskCount: apiAnalytics.highRiskCount,
        mediumRiskCount: apiAnalytics.mediumRiskCount,
        lowRiskCount: apiAnalytics.lowRiskCount,
        blockedIPs: apiAnalytics.blockedIPs,
        uniqueIPs: apiAnalytics.uniqueIPs,
        lastUpdated: apiAnalytics.lastUpdated
      });
    } else {
      // Fallback to client-side calculation if server doesn't provide analytics
      const highRisk = securityData.filter(item => item.threatScore && item.threatScore > 70).length;
      const mediumRisk = securityData.filter(item => item.threatScore && item.threatScore > 40 && item.threatScore <= 70).length;
      const lowRisk = securityData.filter(item => item.threatScore && item.threatScore <= 40).length;
      
      // Get unique IPs
      const uniqueIPs = new Set(securityData.map(item => item.ipAddress)).size;
      
      // Count blocked IPs
      const blockedCount = securityData.filter(item => item.blockedStatus && item.blockedStatus !== 'none').length;
      
      setStats({
        totalAttempts: securityData.length,
        highRiskCount: highRisk,
        mediumRiskCount: mediumRisk,
        lowRiskCount: lowRisk,
        blockedIPs: blockedCount,
        uniqueIPs: uniqueIPs,
        lastUpdated: new Date().toISOString()
      });
    }
  }, [securityData, data]);

  // Format timestamp for display
  const formatTimestamp = useCallback((timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      + ' ' + date.toLocaleDateString([], { month: '2-digit', day: '2-digit', year: 'numeric' });
  }, []);

  // Get threat level class based on score
  const getThreatLevelClass = useCallback((score?: number) => {
    if (!score) return 'bg-gray-500';
    if (score > 70) return 'bg-red-500';
    if (score > 40) return 'bg-yellow-500';
    return 'bg-green-500';
  }, []);

  // Get threat level text
  const getThreatLevelText = useCallback((score?: number) => {
    if (!score) return 'Unknown';
    if (score > 70) return 'High';
    if (score > 40) return 'Medium';
    return 'Low';
  }, []);

  // Prepare data for charts
  const pieChartData = [
    { name: 'High Risk', value: stats.highRiskCount },
    { name: 'Medium Risk', value: stats.mediumRiskCount },
    { name: 'Low Risk', value: stats.lowRiskCount },
  ];

  // Timeline data for bar chart
  const prepareTimelineData = useCallback(() => {
    if (!securityData) return [];
    
    // Group attempts by hour
    const timeGroups: Record<string, { time: string, count: number }> = {};
    
    securityData.forEach(attempt => {
      const date = new Date(attempt.timestamp);
      const hourKey = `${date.getHours()}:00`;
      
      if (!timeGroups[hourKey]) {
        timeGroups[hourKey] = { time: hourKey, count: 0 };
      }
      
      timeGroups[hourKey].count++;
    });
    
    return Object.values(timeGroups).sort((a, b) => {
      const hourA = parseInt(a.time.split(':')[0]);
      const hourB = parseInt(b.time.split(':')[0]);
      return hourA - hourB;
    });
  }, [securityData]);

  return (
    <Layout>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-phosphor">Security Monitoring</h1>
            <div className="flex space-x-2">
              <Button 
                variant="link" 
                onClick={() => window.location.href = '/'}
                className="text-static-dark hover:text-phosphor p-0 h-auto text-sm"
              >
                Dashboard
              </Button>
              <span className="text-static-dark">|</span>
              <Button 
                variant="link" 
                onClick={() => window.location.href = '/project-management'}
                className="text-static-dark hover:text-phosphor p-0 h-auto text-sm"
              >
                Project Management
              </Button>
            </div>
          </div>
          <div className="flex items-center">
            <div className={`h-2 w-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} mr-2`}></div>
            <span className="text-sm text-static-dark">
              {isConnected ? 'Live Monitoring Active' : 'Monitoring Disconnected'}
            </span>
          </div>
        </div>

        {/* Security Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-obsidian-dark border-obsidian-light">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-static">Total Attempts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <ShieldAlertIcon className="h-5 w-5 mr-2 text-phosphor" />
                <div className="text-2xl font-bold text-phosphor">{stats.totalAttempts}</div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-obsidian-dark border-obsidian-light">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-static">High Risk Threats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <AlertTriangleIcon className="h-5 w-5 mr-2 text-danger" />
                <div className="text-2xl font-bold text-danger">{stats.highRiskCount}</div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-obsidian-dark border-obsidian-light">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-static">Unique IP Addresses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <MapPinIcon className="h-5 w-5 mr-2 text-amber" />
                <div className="text-2xl font-bold text-amber">{stats.uniqueIPs}</div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-obsidian-dark border-obsidian-light">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-static">Blocked Addresses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <LockIcon className="h-5 w-5 mr-2 text-static" />
                <div className="text-2xl font-bold text-static">{stats.blockedIPs}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* WebSocket Status Card */}
        <div className="mb-6">
          <WebSocketStatus />
        </div>

        {/* Advanced Security Panel */}
        <div className="mb-6">
          <AdvancedSecurityPanel isAdmin={data?.threats && (data?.threats.length > 0) ? true : false} />
        </div>
        
        {/* Charts & Analysis */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Threat Distribution */}
          <Card className="bg-obsidian-dark border-obsidian-light md:col-span-1">
            <CardHeader>
              <CardTitle className="text-phosphor">Threat Distribution</CardTitle>
              <CardDescription className="text-static-dark">Risk level analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => [`${value} attempts`, '']}
                      contentStyle={{ background: '#1e1e2f', border: 'none', borderRadius: '4px' }}
                      itemStyle={{ color: '#a3a3c2' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                
                <div className="flex flex-wrap justify-center gap-4 mt-2">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                    <span className="text-xs text-static">High ({stats.highRiskCount})</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                    <span className="text-xs text-static">Medium ({stats.mediumRiskCount})</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                    <span className="text-xs text-static">Low ({stats.lowRiskCount})</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Timeline Chart */}
          <Card className="bg-obsidian-dark border-obsidian-light md:col-span-2">
            <CardHeader>
              <CardTitle className="text-phosphor">Attack Timeline</CardTitle>
              <CardDescription className="text-static-dark">Hourly distribution of attacks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={prepareTimelineData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="time" stroke="#666" />
                    <YAxis stroke="#666" />
                    <Tooltip 
                      formatter={(value) => [`${value} attempts`, '']}
                      contentStyle={{ background: '#1e1e2f', border: 'none', borderRadius: '4px' }}
                      itemStyle={{ color: '#a3a3c2' }}
                    />
                    <Bar dataKey="count" fill="#9ecbff" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Encrypted Communications */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Encrypted Comms Panel */}
          <div className="md:col-span-3">
            <EncryptedCommunications />
          </div>
        </div>
        
        {/* Intrusion Attempts Table */}
        <Card className="bg-obsidian-dark border-obsidian-light">
          <CardHeader>
            <CardTitle className="text-phosphor">Intrusion Attempts</CardTitle>
            <CardDescription className="text-static-dark">
              Detailed activity of all unauthorized access attempts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="all">All Attempts</TabsTrigger>
                <TabsTrigger value="high-risk">High Risk</TabsTrigger>
                <TabsTrigger value="blocked">Blocked IPs</TabsTrigger>
              </TabsList>
              
              <TabsContent value="all" className="w-full">
                {isLoading ? (
                  <div className="text-center py-4 text-static-dark">Loading security data...</div>
                ) : isError ? (
                  <div className="text-center py-4 text-danger">Error loading security data</div>
                ) : securityData && securityData.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-static uppercase border-b border-obsidian-light">
                        <tr>
                          <th className="px-4 py-3">Timestamp</th>
                          <th className="px-4 py-3">IP Address</th>
                          <th className="px-4 py-3">Access Code</th>
                          <th className="px-4 py-3">Threat Level</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {securityData.map((attempt, index) => (
                          <tr 
                            key={index} 
                            className="border-b border-obsidian-light hover:bg-obsidian-light/30 cursor-pointer"
                            onClick={() => setSelectedAttempt(attempt)}
                          >
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center">
                                <ClockIcon className="h-3 w-3 mr-2 text-static-dark" />
                                <span className="text-static-dark">
                                  {formatTimestamp(attempt.timestamp)}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center">
                                <MapPinIcon className="h-3 w-3 mr-2 text-static-dark" />
                                <span className="text-phosphor">{attempt.ipAddress}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-amber">
                                {attempt.accessCodeMasked || attempt.accessCode.replace(/./g, '*')}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <Badge 
                                className={`${getThreatLevelClass(attempt.threatScore)} text-white`}
                              >
                                {getThreatLevelText(attempt.threatScore)}
                              </Badge>
                            </td>
                            <td className="px-4 py-3">
                              {attempt.blockedStatus === 'permanent' ? (
                                <Badge variant="destructive">Blocked</Badge>
                              ) : attempt.blockedStatus === 'temporary' ? (
                                <Badge variant="default">Temp. Blocked</Badge>
                              ) : (
                                <Badge variant="outline" className="text-static-dark">Monitored</Badge>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                className="text-xs text-phosphor hover:text-phosphor/80"
                                onClick={(e) => {
                                  e.stopPropagation(); // Don't select the row
                                  setSelectedAttempt(attempt);
                                  setBlockStatus(attempt.blockedStatus || 'none');
                                  setBlockDialogOpen(true);
                                }}
                              >
                                Manage
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-static-dark">
                    <ShieldAlertIcon className="h-12 w-12 mx-auto mb-3 text-static-dark/50" />
                    <p>No intrusion attempts have been detected yet.</p>
                    <p className="text-sm text-static-dark/70 mt-1">
                      The system will automatically log and analyze any unauthorized access attempts.
                    </p>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="high-risk" className="w-full">
                {securityData && securityData.filter(a => a.threatScore && a.threatScore > 70).length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-static uppercase border-b border-obsidian-light">
                        <tr>
                          <th className="px-4 py-3">Timestamp</th>
                          <th className="px-4 py-3">IP Address</th>
                          <th className="px-4 py-3">Access Code</th>
                          <th className="px-4 py-3">Threat Score</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {securityData
                          .filter(a => a.threatScore && a.threatScore > 70)
                          .map((attempt, index) => (
                            <tr 
                              key={index} 
                              className="border-b border-obsidian-light hover:bg-obsidian-light/30 cursor-pointer"
                              onClick={() => setSelectedAttempt(attempt)}
                            >
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="text-static-dark">
                                  {formatTimestamp(attempt.timestamp)}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="text-phosphor">{attempt.ipAddress}</span>
                              </td>
                              <td className="px-4 py-3">
                                <span className="text-amber">
                                  {attempt.accessCodeMasked || attempt.accessCode.replace(/./g, '*')}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span className="text-danger font-bold">
                                  {attempt.threatScore}/100
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                {attempt.blockedStatus === 'permanent' ? (
                                  <Badge variant="destructive">Blocked</Badge>
                                ) : attempt.blockedStatus === 'temporary' ? (
                                  <Badge variant="default">Temp. Blocked</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-static-dark">Monitored</Badge>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  className="text-xs text-phosphor hover:text-phosphor/80"
                                  onClick={(e) => {
                                    e.stopPropagation(); // Don't select the row
                                    setSelectedAttempt(attempt);
                                    setBlockStatus(attempt.blockedStatus || 'none');
                                    setBlockDialogOpen(true);
                                  }}
                                >
                                  Manage
                                </Button>
                              </td>
                            </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-static-dark">
                    <ShieldAlertIcon className="h-12 w-12 mx-auto mb-3 text-static-dark/50" />
                    <p>No high-risk threats detected.</p>
                    <p className="text-sm text-static-dark/70 mt-1">
                      Threats with a risk score above 70 will appear here.
                    </p>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="blocked" className="w-full">
                {securityData && securityData.filter(a => a.blockedStatus && a.blockedStatus !== 'none').length > 0 ? (
                  <div className="overflow-x-auto">
                    {/* Same table structure as other tabs, filtered for blocked IPs */}
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-static uppercase border-b border-obsidian-light">
                        <tr>
                          <th className="px-4 py-3">IP Address</th>
                          <th className="px-4 py-3">Block Status</th>
                          <th className="px-4 py-3">Last Attempt</th>
                          <th className="px-4 py-3">Threat Score</th>
                          <th className="px-4 py-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {securityData
                          .filter(a => a.blockedStatus && a.blockedStatus !== 'none')
                          .map((attempt, index) => (
                            <tr 
                              key={index} 
                              className="border-b border-obsidian-light hover:bg-obsidian-light/30 cursor-pointer"
                              onClick={() => setSelectedAttempt(attempt)}
                            >
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="text-phosphor">{attempt.ipAddress}</span>
                              </td>
                              <td className="px-4 py-3">
                                {attempt.blockedStatus === 'permanent' ? (
                                  <Badge variant="destructive">Permanent</Badge>
                                ) : (
                                  <Badge variant="default">Temporary</Badge>
                                )}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="text-static-dark">
                                  {formatTimestamp(attempt.timestamp)}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span className={attempt.threatScore && attempt.threatScore > 70 ? "text-danger font-bold" : "text-amber"}>
                                  {attempt.threatScore}/100
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  className="text-xs text-phosphor hover:text-phosphor/80"
                                  onClick={(e) => {
                                    e.stopPropagation(); // Don't select the row
                                    setSelectedAttempt(attempt);
                                    setBlockStatus('none'); // Default to unblocking
                                    setBlockDialogOpen(true);
                                  }}
                                >
                                  Manage
                                </Button>
                              </td>
                            </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-static-dark">
                    <LockIcon className="h-12 w-12 mx-auto mb-3 text-static-dark/50" />
                    <p>No IPs have been blocked.</p>
                    <p className="text-sm text-static-dark/70 mt-1">
                      Blocked IP addresses will appear here.
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
        
        {/* Threat Details Modal */}
        {selectedAttempt && (
          <motion.div 
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setSelectedAttempt(null)}
          >
            <motion.div 
              className="bg-obsidian-dark border border-obsidian-light rounded-md max-w-3xl w-full overflow-hidden"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-phosphor">Threat Details</h3>
                    <p className="text-static-dark">
                      {formatTimestamp(selectedAttempt.timestamp)}
                    </p>
                  </div>
                  <Badge 
                    className={`${getThreatLevelClass(selectedAttempt.threatScore)} text-white`}
                  >
                    {getThreatLevelText(selectedAttempt.threatScore)} Risk
                  </Badge>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <h4 className="text-sm font-medium text-static mb-2">Attacker Information</h4>
                    <div className="bg-obsidian rounded p-3 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-static-dark">IP Address:</span>
                        <span className="text-phosphor">{selectedAttempt.ipAddress}</span>
                      </div>
                      {selectedAttempt.fingerprint && (
                        <div className="flex justify-between">
                          <span className="text-static-dark">Fingerprint:</span>
                          <span className="text-phosphor">{selectedAttempt.fingerprint}</span>
                        </div>
                      )}
                      {selectedAttempt.geoLocation && (
                        <div className="flex justify-between">
                          <span className="text-static-dark">Location:</span>
                          <span className="text-phosphor">
                            {[
                              selectedAttempt.geoLocation.city,
                              selectedAttempt.geoLocation.region,
                              selectedAttempt.geoLocation.country
                            ].filter(Boolean).join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-static mb-2">Attack Details</h4>
                    <div className="bg-obsidian rounded p-3 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-static-dark">Access Code:</span>
                        <span className="text-phosphor">
                          {selectedAttempt.accessCodeMasked || selectedAttempt.accessCode.replace(/./g, '*')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-static-dark">Threat Score:</span>
                        <span className={selectedAttempt.threatScore && selectedAttempt.threatScore > 70 ? "text-danger" : "text-amber"}>
                          {selectedAttempt.threatScore || 'Unknown'}/100
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-static-dark">Status:</span>
                        <span className="text-phosphor">
                          {selectedAttempt.blockedStatus === 'permanent' ? 'Permanently Blocked' : 
                           selectedAttempt.blockedStatus === 'temporary' ? 'Temporarily Blocked' : 
                           'Monitored'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {selectedAttempt.patternAnalysis && (
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-static mb-2">AI Analysis</h4>
                    <div className="bg-obsidian rounded p-3">
                      <p className="text-amber">{selectedAttempt.patternAnalysis}</p>
                    </div>
                  </div>
                )}
                
                {selectedAttempt.userAgent && (
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-static mb-2">Device Information</h4>
                    <div className="bg-obsidian rounded p-3">
                      <div className="flex items-start">
                        <Monitor className="h-4 w-4 mt-1 mr-2 text-static-dark" />
                        <span className="text-static text-sm">{selectedAttempt.userAgent}</span>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Action buttons */}
                <div className="flex justify-end gap-2">
                  <Button 
                    size="sm"
                    variant={selectedAttempt.blockedStatus === 'none' ? "destructive" : "default"}
                    onClick={() => {
                      // Pre-set the block status based on current state
                      setBlockStatus(selectedAttempt.blockedStatus === 'none' ? 'temporary' : 'none');
                      setBlockDialogOpen(true);
                    }}
                  >
                    {selectedAttempt.blockedStatus === 'none' ? 'Block IP' : 'Unblock IP'}
                  </Button>
                  <Button 
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedAttempt(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
        
        {/* Block/Unblock IP Dialog */}
        <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
          <DialogContent className="bg-obsidian-dark border-obsidian-light sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-phosphor">
                {selectedAttempt?.blockedStatus !== 'none' ? 'Unblock IP Address' : 'Block IP Address'}
              </DialogTitle>
              <DialogDescription className="text-static-dark">
                {selectedAttempt?.blockedStatus !== 'none' 
                  ? `Are you sure you want to unblock ${selectedAttempt?.ipAddress}?` 
                  : `Set blocking options for ${selectedAttempt?.ipAddress}`}
              </DialogDescription>
            </DialogHeader>
            
            {selectedAttempt?.blockedStatus === 'none' && (
              <div className="py-4">
                <RadioGroup value={blockStatus} onValueChange={(value: 'none' | 'temporary' | 'permanent') => setBlockStatus(value)}>
                  <div className="flex items-start space-x-2 space-y-0 mb-4">
                    <RadioGroupItem value="temporary" id="temporary" className="mt-1" />
                    <div className="grid gap-1.5">
                      <Label htmlFor="temporary" className="text-phosphor">Temporary Block</Label>
                      <p className="text-sm text-static-dark">
                        Block this IP for 24 hours. Access attempts from this IP will be rejected, but not permanently banned.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2 space-y-0">
                    <RadioGroupItem value="permanent" id="permanent" className="mt-1" />
                    <div className="grid gap-1.5">
                      <Label htmlFor="permanent" className="text-danger">Permanent Block</Label>
                      <p className="text-sm text-static-dark">
                        Permanently block this IP. No access attempts from this address will be processed. 
                        This action can be reversed later.
                      </p>
                    </div>
                  </div>
                </RadioGroup>
              </div>
            )}
            
            <DialogFooter className="flex flex-col sm:flex-row sm:justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setBlockDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant={selectedAttempt?.blockedStatus !== 'none' ? "default" : "destructive"}
                onClick={() => {
                  if (selectedAttempt) {
                    updateBlockStatus.mutate({
                      ipAddress: selectedAttempt.ipAddress,
                      blockedStatus: blockStatus
                    });
                  }
                }}
                disabled={updateBlockStatus.isPending}
              >
                {updateBlockStatus.isPending ? 'Processing...' : selectedAttempt?.blockedStatus !== 'none' ? 'Confirm Unblock' : 'Confirm Block'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default SecurityMonitoring;