import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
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
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableHeader, 
  TableRow, 
  TableHead, 
  TableBody, 
  TableCell 
} from "@/components/ui/table";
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
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Loader2, 
  Plus, 
  Edit, 
  Trash, 
  RefreshCw, 
  Link as LinkIcon, 
  Shield, 
  Database 
} from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/hooks/use-toast";

// Define the form schema
const formSchema = z.object({
  systemName: z.string().min(2, "System name must be at least 2 characters"),
  connectionString: z.string().min(5, "Connection string is required"),
  username: z.string().optional(),
  password: z.string().optional(),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
  mappingConfig: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

/**
 * ERPIntegration - Manage ERP system integrations for estimations
 */
export default function ERPIntegration() {
  const [isNewIntegrationOpen, setIsNewIntegrationOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState("integrations");
  
  // Fetch ERP integration settings
  const erpIntegrationsQuery = useQuery({
    queryKey: ['/api/estimation-sales/erp-integrations'],
    // The query will use the default fetcher from our setup
  });

  // Fetch ERP sync logs
  const erpSyncLogsQuery = useQuery({
    queryKey: ['/api/estimation-sales/erp-sync-logs'],
    // The query will use the default fetcher from our setup
  });

  // Form for adding new ERP integration
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      systemName: "",
      connectionString: "",
      username: "",
      password: "",
      isDefault: false,
      isActive: true,
      mappingConfig: JSON.stringify({
        "estimationFields": {
          "projectName": "Project_Name",
          "clientName": "Customer_ID",
          "estimationNumber": "External_Ref_Num"
        },
        "materialFields": {
          "itemNumber": "Inventory_ID",
          "description": "Description",
          "quantity": "Quantity",
          "unitPrice": "Unit_Price"
        }
      }, null, 2)
    },
  });

  async function onSubmit(values: FormValues) {
    try {
      // Submit form logic would go here
      console.log(values);
      
      // Show success message
      toast({
        title: "ERP Integration Added",
        description: `${values.systemName} has been successfully configured.`,
      });
      
      // Close the dialog
      setIsNewIntegrationOpen(false);
      
      // Reset the form
      form.reset();
    } catch (error) {
      console.error('Error adding ERP integration:', error);
      
      // Show error message
      toast({
        title: "Error",
        description: "Failed to add ERP integration. Please try again.",
        variant: "destructive",
      });
    }
  }

  // Sample data for ERP integrations
  const sampleIntegrations = [
    {
      id: 1,
      systemName: "Acumatica ERP",
      connectionString: "https://acumatica.example.com/api",
      username: "api_integration",
      isDefault: true,
      lastSyncDate: "2025-04-05T14:30:00Z",
      isActive: true
    },
    {
      id: 2,
      systemName: "SAP Business One",
      connectionString: "https://sapb1.example.com/b1api",
      username: "erp_user",
      isDefault: false,
      lastSyncDate: "2025-04-01T10:15:00Z",
      isActive: true
    }
  ];

  // Sample data for sync logs
  const sampleSyncLogs = [
    {
      id: 1,
      integrationId: 1,
      integrationName: "Acumatica ERP",
      syncTime: "2025-04-05T14:30:00Z",
      status: "SUCCESS",
      itemsProcessed: 5,
      itemsSucceeded: 5,
      itemsFailed: 0,
      errors: null
    },
    {
      id: 2,
      integrationId: 1,
      integrationName: "Acumatica ERP",
      syncTime: "2025-04-03T09:45:00Z",
      status: "PARTIAL",
      itemsProcessed: 8,
      itemsSucceeded: 6,
      itemsFailed: 2,
      errors: [
        { item: "EST-2025-004", reason: "Invalid client reference" },
        { item: "EST-2025-006", reason: "Missing required field" }
      ]
    },
    {
      id: 3,
      integrationId: 2,
      integrationName: "SAP Business One",
      syncTime: "2025-04-01T10:15:00Z",
      status: "SUCCESS",
      itemsProcessed: 3,
      itemsSucceeded: 3,
      itemsFailed: 0,
      errors: null
    }
  ];

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">ERP Integration</h1>
            <div className="flex mt-2 space-x-2 text-sm text-static-dark">
              <Link href="/" className="hover:text-phosphor">Dashboard</Link>
              <span>|</span>
              <Link href="/estimation-sales" className="hover:text-phosphor">Estimation & Sales</Link>
              <span>|</span>
              <Link href="/estimation-sales/erp" className="text-phosphor">ERP Integration</Link>
            </div>
          </div>
          <Dialog open={isNewIntegrationOpen} onOpenChange={setIsNewIntegrationOpen}>
            <DialogTrigger asChild>
              <Button className="bg-phosphor hover:bg-phosphor/90">
                <Plus className="mr-2 h-4 w-4" />
                Add ERP System
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Add ERP Integration</DialogTitle>
                <DialogDescription>
                  Configure a new ERP system integration for estimation export.
                </DialogDescription>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="systemName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>System Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Acumatica ERP, SAP Business One" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="connectionString"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Connection String/URL</FormLabel>
                        <FormControl>
                          <Input placeholder="https://your-erp-system.com/api" {...field} />
                        </FormControl>
                        <FormDescription>
                          The base URL or connection string for the ERP API
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input placeholder="API username" {...field} />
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
                          <FormLabel>Password/API Key</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="API password or key" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="flex space-x-4">
                    <FormField
                      control={form.control}
                      name="isDefault"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0">Set as default ERP system</FormLabel>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0">Active</FormLabel>
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="mappingConfig"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Field Mapping Configuration (JSON)</FormLabel>
                        <FormControl>
                          <textarea
                            className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            placeholder="JSON mapping configuration"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Maps estimation fields to ERP system fields
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsNewIntegrationOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" className="bg-phosphor hover:bg-phosphor/90">
                      Add Integration
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs 
          defaultValue="integrations" 
          value={selectedTab} 
          onValueChange={setSelectedTab} 
          className="mb-8"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="integrations">ERP Systems</TabsTrigger>
            <TabsTrigger value="sync-logs">Sync History</TabsTrigger>
          </TabsList>
          
          {/* ERP Integrations Tab */}
          <TabsContent value="integrations" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Configured ERP Systems</CardTitle>
                <CardDescription>
                  Manage your ERP system integrations for estimations export
                </CardDescription>
              </CardHeader>
              <CardContent>
                {erpIntegrationsQuery.isLoading ? (
                  <div className="flex justify-center items-center h-40">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : erpIntegrationsQuery.isError ? (
                  <div className="text-center py-4 text-destructive">
                    Error loading ERP integrations. Please try again.
                  </div>
                ) : sampleIntegrations.length === 0 ? (
                  <div className="text-center py-10">
                    <Database className="h-12 w-12 mx-auto mb-3 text-static-dark/50" />
                    <h3 className="text-lg font-medium">No ERP Systems Configured</h3>
                    <p className="text-muted-foreground mt-1 mb-4">
                      You haven't added any ERP system integrations yet.
                    </p>
                    <Button onClick={() => setIsNewIntegrationOpen(true)}>
                      Add ERP System
                    </Button>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>System Name</TableHead>
                        <TableHead>Connection URL</TableHead>
                        <TableHead>Username</TableHead>
                        <TableHead>Last Sync</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sampleIntegrations.map((integration) => (
                        <TableRow key={integration.id}>
                          <TableCell className="font-medium">
                            {integration.systemName}
                            {integration.isDefault && (
                              <Badge variant="outline" className="ml-2">Default</Badge>
                            )}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate">
                            {integration.connectionString}
                          </TableCell>
                          <TableCell>{integration.username}</TableCell>
                          <TableCell>
                            {integration.lastSyncDate ? formatDate(integration.lastSyncDate) : "Never"}
                          </TableCell>
                          <TableCell>
                            {integration.isActive ? (
                              <Badge variant="success">Active</Badge>
                            ) : (
                              <Badge variant="outline">Inactive</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end space-x-2">
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4" />
                                <span className="sr-only">Edit</span>
                              </Button>
                              <Button variant="outline" size="sm">
                                <RefreshCw className="h-4 w-4" />
                                <span className="sr-only">Sync Now</span>
                              </Button>
                              <Button variant="outline" size="sm" className="text-destructive">
                                <Trash className="h-4 w-4" />
                                <span className="sr-only">Delete</span>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Sync Logs Tab */}
          <TabsContent value="sync-logs" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>ERP Synchronization History</CardTitle>
                <CardDescription>
                  View the history of estimation exports to ERP systems
                </CardDescription>
              </CardHeader>
              <CardContent>
                {erpSyncLogsQuery.isLoading ? (
                  <div className="flex justify-center items-center h-40">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : erpSyncLogsQuery.isError ? (
                  <div className="text-center py-4 text-destructive">
                    Error loading sync logs. Please try again.
                  </div>
                ) : sampleSyncLogs.length === 0 ? (
                  <div className="text-center py-10">
                    <RefreshCw className="h-12 w-12 mx-auto mb-3 text-static-dark/50" />
                    <h3 className="text-lg font-medium">No Sync Logs Found</h3>
                    <p className="text-muted-foreground mt-1">
                      No synchronization operations have been performed yet.
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ERP System</TableHead>
                        <TableHead>Sync Time</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Items Processed</TableHead>
                        <TableHead>Success/Fail</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sampleSyncLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="font-medium">
                            {log.integrationName}
                          </TableCell>
                          <TableCell>
                            {formatDate(log.syncTime)}
                          </TableCell>
                          <TableCell>
                            {log.status === "SUCCESS" ? (
                              <Badge variant="success">Success</Badge>
                            ) : log.status === "PARTIAL" ? (
                              <Badge variant="warning">Partial</Badge>
                            ) : (
                              <Badge variant="destructive">Failed</Badge>
                            )}
                          </TableCell>
                          <TableCell>{log.itemsProcessed}</TableCell>
                          <TableCell>
                            {log.itemsSucceeded}/{log.itemsFailed}
                          </TableCell>
                          <TableCell className="text-right">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm">
                                  Details
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="sm:max-w-[600px]">
                                <DialogHeader>
                                  <DialogTitle>Sync Log Details</DialogTitle>
                                  <DialogDescription>
                                    {log.integrationName} - {formatDate(log.syncTime)}
                                  </DialogDescription>
                                </DialogHeader>
                                
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="text-sm font-semibold">Status</h4>
                                      <p>{log.status}</p>
                                    </div>
                                    <div>
                                      <h4 className="text-sm font-semibold">Items Processed</h4>
                                      <p>{log.itemsProcessed}</p>
                                    </div>
                                    <div>
                                      <h4 className="text-sm font-semibold">Success</h4>
                                      <p>{log.itemsSucceeded}</p>
                                    </div>
                                    <div>
                                      <h4 className="text-sm font-semibold">Failed</h4>
                                      <p>{log.itemsFailed}</p>
                                    </div>
                                  </div>
                                  
                                  {log.errors && log.errors.length > 0 && (
                                    <div>
                                      <h4 className="text-sm font-semibold mb-2">Errors</h4>
                                      <div className="bg-muted p-3 rounded-md text-sm">
                                        <pre className="whitespace-pre-wrap">
                                          {log.errors.map((error, index) => (
                                            <div key={index} className="mb-1">
                                              <span className="font-semibold">{error.item}:</span> {error.reason}
                                            </div>
                                          ))}
                                        </pre>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </DialogContent>
                            </Dialog>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}