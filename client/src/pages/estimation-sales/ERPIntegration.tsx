import React, { useState } from "react";
import { Layout } from "../../components/Layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Database,
  RefreshCw,
  Plus,
  Edit,
  Trash,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  FileText,
  Key,
  Settings,
  UserCog,
  Globe,
  CloudCog,
  PlayCircle,
  Download,
  Upload,
  ShieldAlert,
  LucideIcon
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

/**
 * ERPIntegration - Configure and manage ERP system integrations for estimations
 */
export default function ERPIntegration() {
  const [activeTab, setActiveTab] = useState("connections");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState<any>(null);

  // Sample data for ERP integrations
  const erpIntegrations = [
    {
      id: 1,
      name: "Acumatica ERP",
      system: "acumatica",
      url: "https://acumatica.example.com/api",
      status: "active",
      lastSync: "Apr 5, 2025 14:32",
      authType: "oauth2",
      createdDate: "Mar 15, 2025",
    },
    {
      id: 2,
      name: "SAP Business One",
      system: "sap",
      url: "https://sapb1.example.com/odata",
      status: "error",
      lastSync: "Apr 3, 2025 09:15",
      authType: "apikey",
      createdDate: "Feb 28, 2025",
    },
    {
      id: 3,
      name: "NetSuite ERP",
      system: "netsuite",
      url: "https://netsuite.example.com/services/rest",
      status: "inactive",
      lastSync: "Never",
      authType: "oauth2",
      createdDate: "Apr 1, 2025",
    },
  ];

  // Sample data for sync logs
  const syncLogs = [
    {
      id: 1,
      integrationId: 1,
      integrationName: "Acumatica ERP",
      timestamp: "Apr 5, 2025 14:32:45",
      status: "success",
      records: 18,
      duration: "45 seconds",
      message: "Successfully synchronized 18 estimation records",
    },
    {
      id: 2,
      integrationId: 1,
      integrationName: "Acumatica ERP",
      timestamp: "Apr 4, 2025 10:15:22",
      status: "success",
      records: 12,
      duration: "38 seconds",
      message: "Successfully synchronized 12 estimation records",
    },
    {
      id: 3,
      integrationId: 2,
      integrationName: "SAP Business One",
      timestamp: "Apr 3, 2025 09:15:18",
      status: "error",
      records: 0,
      duration: "12 seconds",
      message: "API Authentication failed: Invalid credentials",
    },
    {
      id: 4,
      integrationId: 1,
      integrationName: "Acumatica ERP",
      timestamp: "Apr 2, 2025 15:45:03",
      status: "success",
      records: 8,
      duration: "30 seconds",
      message: "Successfully synchronized 8 estimation records",
    },
    {
      id: 5,
      integrationId: 1,
      integrationName: "Acumatica ERP",
      timestamp: "Apr 1, 2025 11:22:59",
      status: "warning",
      records: 15,
      duration: "42 seconds",
      message: "Synchronized 15 records with 3 warnings: Field mapping issues detected",
    },
  ];

  // Define form schema for adding/editing an ERP integration
  const integrationFormSchema = z.object({
    name: z.string().min(2, { message: "Name is required" }),
    system: z.string().min(1, { message: "ERP system is required" }),
    url: z.string().url({ message: "Invalid URL format" }),
    authType: z.string().min(1, { message: "Authentication type is required" }),
    apiKey: z.string().optional(),
    clientId: z.string().optional(),
    clientSecret: z.string().optional(),
    username: z.string().optional(),
    password: z.string().optional(),
    isActive: z.boolean().default(true),
    syncFrequency: z.string().optional(),
  });

  // Form for adding/editing an ERP integration
  const form = useForm<z.infer<typeof integrationFormSchema>>({
    resolver: zodResolver(integrationFormSchema),
    defaultValues: {
      name: "",
      system: "",
      url: "",
      authType: "oauth2",
      apiKey: "",
      clientId: "",
      clientSecret: "",
      username: "",
      password: "",
      isActive: true,
      syncFrequency: "daily",
    },
  });

  // Edit integration handler
  const handleEditIntegration = (integration: any) => {
    setSelectedIntegration(integration);
    form.reset({
      name: integration.name,
      system: integration.system,
      url: integration.url,
      authType: integration.authType,
      apiKey: "••••••••••••••••",
      clientId: integration.authType === 'oauth2' ? "••••••••••••••••" : "",
      clientSecret: integration.authType === 'oauth2' ? "••••••••••••••••" : "",
      username: integration.authType === 'basic' ? "admin_user" : "",
      password: integration.authType === 'basic' ? "••••••••••••••••" : "",
      isActive: integration.status === 'active',
      syncFrequency: "daily",
    });
    setIsAddDialogOpen(true);
  };

  // Delete integration handler
  const handleDeleteIntegration = (integration: any) => {
    setSelectedIntegration(integration);
    setIsDeleteDialogOpen(true);
  };

  // Save integration handler
  const onSubmit = (data: z.infer<typeof integrationFormSchema>) => {
    console.log("Form data submitted:", data);
    setIsAddDialogOpen(false);
    // In a real app, this would save the integration to the backend
  };

  // Sync now handler
  const handleSyncNow = (integrationId: number) => {
    console.log(`Triggering manual sync for integration ID: ${integrationId}`);
    // In a real app, this would trigger a sync job
  };

  // Map system names to icons for visual identification
  const systemIcons: Record<string, LucideIcon> = {
    acumatica: CloudCog,
    sap: Database,
    netsuite: Globe,
    dynamics: Settings,
    quickbooks: FileText,
    oracle: Database,
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">
              ERP Integration
            </h1>
            <p className="text-static-dark mt-1">
              Connect estimation data with external ERP systems
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => {
              setSelectedIntegration(null);
              form.reset({
                name: "",
                system: "",
                url: "",
                authType: "oauth2",
                apiKey: "",
                clientId: "",
                clientSecret: "",
                username: "",
                password: "",
                isActive: true,
                syncFrequency: "daily",
              });
              setIsAddDialogOpen(true);
            }}>
              <Plus className="mr-2 h-4 w-4" />
              Add ERP Connection
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="connections" value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connections">ERP Connections</TabsTrigger>
            <TabsTrigger value="sync-logs">Synchronization Logs</TabsTrigger>
          </TabsList>
          
          {/* Connections Tab */}
          <TabsContent value="connections" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>External ERP Connections</CardTitle>
                <CardDescription>
                  Manage connections to external ERP systems for estimation data synchronization
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ERP System</TableHead>
                      <TableHead>Endpoint URL</TableHead>
                      <TableHead>Auth Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Sync</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {erpIntegrations.length > 0 ? (
                      erpIntegrations.map((integration) => {
                        const SystemIcon = systemIcons[integration.system] || Database;
                        return (
                          <TableRow key={integration.id}>
                            <TableCell className="font-medium">
                              <div className="flex items-center">
                                <div className="bg-obsidian-light rounded-md p-1 mr-2">
                                  <SystemIcon className="h-4 w-4 text-static" />
                                </div>
                                <div>
                                  <div>{integration.name}</div>
                                  <div className="text-xs text-static-dark">
                                    Created: {integration.createdDate}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="max-w-[180px] truncate">
                              {integration.url}
                            </TableCell>
                            <TableCell>
                              {integration.authType === 'oauth2' && (
                                <Badge variant="outline" className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                                  OAuth 2.0
                                </Badge>
                              )}
                              {integration.authType === 'apikey' && (
                                <Badge variant="outline" className="bg-purple-100 text-purple-800 hover:bg-purple-100">
                                  API Key
                                </Badge>
                              )}
                              {integration.authType === 'basic' && (
                                <Badge variant="outline" className="bg-orange-100 text-orange-800 hover:bg-orange-100">
                                  Basic Auth
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {integration.status === 'active' && (
                                <Badge variant="outline" className="bg-green-100 text-green-800 hover:bg-green-100">
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  Active
                                </Badge>
                              )}
                              {integration.status === 'inactive' && (
                                <Badge variant="outline" className="text-static-dark">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Inactive
                                </Badge>
                              )}
                              {integration.status === 'error' && (
                                <Badge variant="outline" className="bg-red-100 text-red-800 hover:bg-red-100">
                                  <XCircle className="h-3 w-3 mr-1" />
                                  Error
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {integration.lastSync !== 'Never'
                                ? integration.lastSync
                                : <span className="text-static-dark italic">Never</span>
                              }
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-blue-600"
                                  onClick={() => handleSyncNow(integration.id)}
                                  disabled={integration.status === 'error' || integration.status === 'inactive'}
                                >
                                  <RefreshCw className="h-4 w-4" />
                                  <span className="sr-only">Sync Now</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditIntegration(integration)}
                                >
                                  <Edit className="h-4 w-4" />
                                  <span className="sr-only">Edit</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive"
                                  onClick={() => handleDeleteIntegration(integration)}
                                >
                                  <Trash className="h-4 w-4" />
                                  <span className="sr-only">Delete</span>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <div className="flex flex-col items-center justify-center">
                            <Database className="h-8 w-8 text-static-dark mb-2" />
                            <p className="text-lg text-static-dark mb-1">No ERP connections found</p>
                            <p className="text-sm text-static-dark mb-4">
                              Connect to your external ERP systems to synchronize estimation data
                            </p>
                            <Button 
                              onClick={() => {
                                setSelectedIntegration(null);
                                form.reset();
                                setIsAddDialogOpen(true);
                              }}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Add ERP Connection
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Integration Help Card */}
            <Card>
              <CardHeader>
                <CardTitle>About ERP Integration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-obsidian-light bg-opacity-30 p-4 rounded-md">
                      <div className="flex flex-col items-center text-center">
                        <CloudCog className="h-8 w-8 text-phosphor mb-2" />
                        <h3 className="text-base font-medium mb-1">Bidirectional Sync</h3>
                        <p className="text-sm text-static-dark">
                          Automatically sync estimation data with your ERP system to maintain
                          consistency across systems.
                        </p>
                      </div>
                    </div>
                    <div className="bg-obsidian-light bg-opacity-30 p-4 rounded-md">
                      <div className="flex flex-col items-center text-center">
                        <Key className="h-8 w-8 text-phosphor mb-2" />
                        <h3 className="text-base font-medium mb-1">Secure Authentication</h3>
                        <p className="text-sm text-static-dark">
                          Support for multiple authentication methods including OAuth 2.0,
                          API Keys, and Basic Authentication.
                        </p>
                      </div>
                    </div>
                    <div className="bg-obsidian-light bg-opacity-30 p-4 rounded-md">
                      <div className="flex flex-col items-center text-center">
                        <RefreshCw className="h-8 w-8 text-phosphor mb-2" />
                        <h3 className="text-base font-medium mb-1">Automated Scheduling</h3>
                        <p className="text-sm text-static-dark">
                          Set up automatic synchronization on daily, hourly, or custom schedules
                          to keep your data up to date.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-sm text-static-dark mt-4">
                    <p className="mb-2">
                      <strong>Supported ERP Systems:</strong> Acumatica, SAP Business One, NetSuite, 
                      Microsoft Dynamics, QuickBooks, and Oracle ERP Cloud.
                    </p>
                    <p>
                      <strong>Need help?</strong> Contact your system administrator for API credentials
                      or integration assistance.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Sync Logs Tab */}
          <TabsContent value="sync-logs" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Synchronization Logs</CardTitle>
                  <CardDescription>
                    History of data synchronization between estimations and ERP systems
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm">
                  <Download className="mr-2 h-4 w-4" />
                  Export Logs
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Integration</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Records</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Message</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {syncLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          {log.timestamp}
                        </TableCell>
                        <TableCell>{log.integrationName}</TableCell>
                        <TableCell>
                          {log.status === 'success' && (
                            <Badge variant="outline" className="bg-green-100 text-green-800 hover:bg-green-100">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Success
                            </Badge>
                          )}
                          {log.status === 'error' && (
                            <Badge variant="outline" className="bg-red-100 text-red-800 hover:bg-red-100">
                              <XCircle className="h-3 w-3 mr-1" />
                              Error
                            </Badge>
                          )}
                          {log.status === 'warning' && (
                            <Badge variant="outline" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
                              <ShieldAlert className="h-3 w-3 mr-1" />
                              Warning
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{log.records}</TableCell>
                        <TableCell>{log.duration}</TableCell>
                        <TableCell className="max-w-[280px] truncate">
                          {log.message}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add/Edit Integration Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {selectedIntegration ? "Edit ERP Connection" : "Add ERP Connection"}
              </DialogTitle>
              <DialogDescription>
                Configure connection details for external ERP system integration
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Connection Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Production Acumatica" {...field} />
                        </FormControl>
                        <FormDescription>
                          Descriptive name for this connection
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="system"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ERP System</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select ERP system" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="acumatica">Acumatica ERP</SelectItem>
                            <SelectItem value="sap">SAP Business One</SelectItem>
                            <SelectItem value="netsuite">NetSuite</SelectItem>
                            <SelectItem value="dynamics">Microsoft Dynamics</SelectItem>
                            <SelectItem value="quickbooks">QuickBooks</SelectItem>
                            <SelectItem value="oracle">Oracle ERP Cloud</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Select your ERP system type
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="url"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>API Endpoint URL</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="https://example.com/api"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Base URL for the ERP system API
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="authType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Authentication Type</FormLabel>
                        <Select
                          onValueChange={(value) => {
                            field.onChange(value);
                            // Reset credential fields based on auth type
                            if (value === 'apikey') {
                              form.setValue('clientId', '');
                              form.setValue('clientSecret', '');
                              form.setValue('username', '');
                              form.setValue('password', '');
                            } else if (value === 'oauth2') {
                              form.setValue('apiKey', '');
                              form.setValue('username', '');
                              form.setValue('password', '');
                            } else if (value === 'basic') {
                              form.setValue('apiKey', '');
                              form.setValue('clientId', '');
                              form.setValue('clientSecret', '');
                            }
                          }}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select authentication type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="oauth2">OAuth 2.0</SelectItem>
                            <SelectItem value="apikey">API Key</SelectItem>
                            <SelectItem value="basic">Basic Authentication</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Authentication method for the API
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="syncFrequency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sync Frequency</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select sync frequency" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="hourly">Hourly</SelectItem>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="manual">Manual Only</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          How often to synchronize data
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {/* Conditional fields based on auth type */}
                  {form.watch('authType') === 'oauth2' && (
                    <>
                      <FormField
                        control={form.control}
                        name="clientId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Client ID</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="OAuth 2.0 Client ID"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="clientSecret"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Client Secret</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="OAuth 2.0 Client Secret"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}
                  
                  {form.watch('authType') === 'apikey' && (
                    <FormField
                      control={form.control}
                      name="apiKey"
                      render={({ field }) => (
                        <FormItem className="md:col-span-2">
                          <FormLabel>API Key</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="API Key"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  
                  {form.watch('authType') === 'basic' && (
                    <>
                      <FormField
                        control={form.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Username</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="API Username"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="API Password"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}
                  
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                          <FormLabel>Active Status</FormLabel>
                          <FormDescription>
                            Enable or disable this ERP connection
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    {selectedIntegration ? "Update Connection" : "Add Connection"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the connection to
                <span className="font-medium text-phosphor"> {selectedIntegration?.name}</span>.
                This action cannot be undone and will prevent any future synchronization with this system.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                <Trash className="mr-2 h-4 w-4" />
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Layout>
  );
}