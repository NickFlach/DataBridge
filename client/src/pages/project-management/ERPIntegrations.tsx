import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "../../components/Layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, RefreshCw, RotateCw, Link as LinkIcon, Check, X, Clock, Database } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";

/**
 * ERP Integrations Page
 * 
 * Allows configuring and managing connections to external ERP systems
 * for synchronizing actual and planned hours and other project data.
 */
export default function ERPIntegrations() {
  // Fetch ERP integrations
  const erpQuery = useQuery({
    queryKey: ['/api/project-management/erp-integrations'],
    // The query will use the default fetcher from our setup
  });
  
  // Fetch ERP sync logs
  const syncLogsQuery = useQuery({
    queryKey: ['/api/project-management/erp-sync-logs'],
    // The query will use the default fetcher from our setup
  });

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-phosphor">ERP Integrations</h1>
          <Dialog>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-1">
                <Plus className="h-4 w-4" />
                New Connection
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New ERP Connection</DialogTitle>
                <DialogDescription>
                  Set up a connection to an external ERP system for data synchronization.
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">
                    Name
                  </Label>
                  <Input id="name" placeholder="Production ERP" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="system-type" className="text-right">
                    System Type
                  </Label>
                  <Select>
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select ERP type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sap">SAP</SelectItem>
                      <SelectItem value="oracle">Oracle</SelectItem>
                      <SelectItem value="microsoft">Microsoft Dynamics</SelectItem>
                      <SelectItem value="custom">Custom API</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="url" className="text-right">
                    API URL
                  </Label>
                  <Input id="url" placeholder="https://api.erp-system.com/v1" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="api-key" className="text-right">
                    API Key
                  </Label>
                  <Input id="api-key" type="password" placeholder="••••••••••••••••" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="sync-interval" className="text-right">
                    Sync Interval
                  </Label>
                  <Select>
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select interval" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hourly">Hourly</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="manual">Manual Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <DialogFooter>
                <Button variant="outline">Cancel</Button>
                <Button>Save Connection</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="connections" className="mb-8">
          <TabsList>
            <TabsTrigger value="connections">Connections</TabsTrigger>
            <TabsTrigger value="sync-history">Sync History</TabsTrigger>
            <TabsTrigger value="mappings">Data Mappings</TabsTrigger>
          </TabsList>
          
          <TabsContent value="connections" className="mt-4">
            {erpQuery.isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : erpQuery.isError ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center text-destructive">
                    Failed to load ERP connections. Please try again later.
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Sample ERP connections - will be replaced with actual data */}
                {sampleErpConnections.map((connection) => (
                  <Card key={connection.id} className="overflow-hidden transition-all hover:shadow-md">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-xl flex items-center gap-2">
                            {getErpSystemIcon(connection.type)}
                            {connection.name}
                          </CardTitle>
                          <CardDescription>{connection.description}</CardDescription>
                        </div>
                        <ConnectionStatusBadge status={connection.status} />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-gray-500">System Type</div>
                          <div>{connection.type}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">Sync Frequency</div>
                          <div>{connection.syncFrequency}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">Last Synced</div>
                          <div>{connection.lastSynced}</div>
                        </div>
                        <div>
                          <div className="text-gray-500">Projects</div>
                          <div>{connection.projectCount} linked</div>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="bg-muted/50 flex justify-between">
                      <Button variant="outline" size="sm" className="flex items-center gap-1">
                        <LinkIcon className="h-4 w-4" />
                        Test Connection
                      </Button>
                      <Button variant="outline" size="sm" className="flex items-center gap-1">
                        <RefreshCw className="h-4 w-4" />
                        Sync Now
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
                
                {/* Empty state for when no connections exist */}
                {sampleErpConnections.length === 0 && (
                  <Card className="col-span-2">
                    <CardContent className="flex flex-col items-center justify-center py-12">
                      <Database className="h-12 w-12 text-gray-300 mb-4" />
                      <h3 className="text-lg font-medium mb-2">No ERP Connections</h3>
                      <p className="text-gray-500 text-center max-w-md mb-6">
                        You haven't set up any ERP system integrations yet. Create a connection to
                        start synchronizing project data with external systems.
                      </p>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button>Create First Connection</Button>
                        </DialogTrigger>
                        {/* Dialog content would be the same as the other one */}
                      </Dialog>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="sync-history" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Synchronization History</CardTitle>
                <CardDescription>
                  Record of all data synchronization events with external ERP systems
                </CardDescription>
              </CardHeader>
              <CardContent>
                {syncLogsQuery.isLoading ? (
                  <div className="flex justify-center items-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : syncLogsQuery.isError ? (
                  <div className="text-center text-destructive">
                    Failed to load sync history. Please try again later.
                  </div>
                ) : (
                  <Table>
                    <TableCaption>Synchronization history for all ERP connections</TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[250px]">Connection</TableHead>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Records Synced</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Triggered By</TableHead>
                        <TableHead className="text-right">Details</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* Sample sync logs - will be replaced with actual data */}
                      {sampleSyncLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="font-medium">{log.connection}</TableCell>
                          <TableCell>{log.timestamp}</TableCell>
                          <TableCell>
                            <SyncStatusBadge status={log.status} />
                          </TableCell>
                          <TableCell>{log.recordsSynced}</TableCell>
                          <TableCell>{log.duration}</TableCell>
                          <TableCell>{log.triggeredBy}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm">
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="mappings" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Data Field Mappings</CardTitle>
                <CardDescription>
                  Configure how fields from external ERP systems map to project data
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center items-center p-12 border rounded-md bg-gray-50">
                  <div className="text-center">
                    <p className="text-gray-500 mb-4">Data mapping configuration interface will appear here</p>
                    <p className="text-sm text-gray-400">Define how external ERP fields map to internal project fields</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

// Utility to get the icon for each ERP system type
function getErpSystemIcon(type: string) {
  switch (type) {
    case "SAP":
      return <Database className="h-5 w-5 text-blue-500" />;
    case "Oracle":
      return <Database className="h-5 w-5 text-red-500" />;
    case "Microsoft Dynamics":
      return <Database className="h-5 w-5 text-green-500" />;
    case "Custom API":
      return <Database className="h-5 w-5 text-purple-500" />;
    default:
      return <Database className="h-5 w-5 text-gray-500" />;
  }
}

// Connection status badge component
function ConnectionStatusBadge({ status }: { status: string }) {
  const variant = {
    'Active': 'success',
    'Error': 'destructive',
    'Pending': 'warning'
  }[status] as 'success' | 'warning' | 'destructive';
  
  const icon = {
    'Active': <Check className="h-3 w-3 mr-1" />,
    'Error': <X className="h-3 w-3 mr-1" />,
    'Pending': <Clock className="h-3 w-3 mr-1" />
  }[status];

  return (
    <Badge variant={variant} className="flex items-center">
      {icon}
      {status}
    </Badge>
  );
}

// Sync status badge component
function SyncStatusBadge({ status }: { status: string }) {
  const variant = {
    'Success': 'success',
    'Failed': 'destructive',
    'Partial': 'warning',
    'In Progress': 'default'
  }[status] as 'success' | 'warning' | 'destructive' | 'default';

  return <Badge variant={variant}>{status}</Badge>;
}

// Sample ERP connections data
const sampleErpConnections = [
  {
    id: 1,
    name: "Production SAP",
    description: "Main SAP ERP system for production data",
    type: "SAP",
    status: "Active",
    syncFrequency: "Daily",
    lastSynced: "April 8, 2025 08:30",
    projectCount: 12
  },
  {
    id: 2,
    name: "Microsoft Dynamics",
    description: "HR and resource allocation system",
    type: "Microsoft Dynamics",
    status: "Active",
    syncFrequency: "Hourly",
    lastSynced: "April 8, 2025 09:15",
    projectCount: 7
  },
  {
    id: 3,
    name: "Legacy Oracle",
    description: "Financial data and billing records",
    type: "Oracle",
    status: "Error",
    syncFrequency: "Weekly",
    lastSynced: "April 1, 2025 12:00",
    projectCount: 4
  },
  {
    id: 4,
    name: "Partner API",
    description: "External contractor hours tracking",
    type: "Custom API",
    status: "Pending",
    syncFrequency: "Manual",
    lastSynced: "Never",
    projectCount: 0
  }
];

// Sample sync logs data
const sampleSyncLogs = [
  {
    id: 1,
    connection: "Production SAP",
    timestamp: "April 8, 2025 08:30",
    status: "Success",
    recordsSynced: 256,
    duration: "1m 45s",
    triggeredBy: "Scheduled"
  },
  {
    id: 2,
    connection: "Microsoft Dynamics",
    timestamp: "April 8, 2025 09:15",
    status: "Success",
    recordsSynced: 114,
    duration: "43s",
    triggeredBy: "Scheduled"
  },
  {
    id: 3,
    connection: "Microsoft Dynamics",
    timestamp: "April 8, 2025 08:15",
    status: "Success",
    recordsSynced: 97,
    duration: "38s",
    triggeredBy: "Scheduled"
  },
  {
    id: 4,
    connection: "Legacy Oracle",
    timestamp: "April 7, 2025 22:00",
    status: "Failed",
    recordsSynced: 0,
    duration: "15s",
    triggeredBy: "Manual"
  },
  {
    id: 5,
    connection: "Production SAP",
    timestamp: "April 7, 2025 08:30",
    status: "Success",
    recordsSynced: 243,
    duration: "1m 52s",
    triggeredBy: "Scheduled"
  },
  {
    id: 6,
    connection: "Production SAP",
    timestamp: "April 6, 2025 14:22",
    status: "Partial",
    recordsSynced: 189,
    duration: "2m 14s",
    triggeredBy: "Manual"
  }
];