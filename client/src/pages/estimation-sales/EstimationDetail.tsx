import React, { useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "../../components/Layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { 
  Table, 
  TableHeader, 
  TableRow, 
  TableHead, 
  TableBody, 
  TableCell 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Loader2, 
  ArrowLeft, 
  Send, 
  Edit, 
  Copy, 
  Download, 
  Clock, 
  DollarSign, 
  Calendar,
  Briefcase,
  Users
} from "lucide-react";

import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";

/**
 * EstimationDetail - View and manage a single estimation
 */
export default function EstimationDetail() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState("overview");
  
  // Fetch estimation details
  const estimationQuery = useQuery({
    queryKey: [`/api/estimation-sales/estimations/${id}`],
    // The query will use the default fetcher from our setup
  });

  // Placeholder data for the estimation (this would normally come from the API)
  const estimation = {
    id: parseInt(id || "1"),
    projectName: "Atlas Control Systems",
    clientName: "Global Tech Industries",
    estimationNumber: "EST-2025-001",
    description: "Comprehensive control system integration for the manufacturing facility, including PLC programming, HMI development, and SCADA implementation.",
    status: "in_review",
    totalLaborHours: 320,
    totalLaborCost: 48000,
    totalMaterialCost: 67500,
    totalSubcontractCost: 15000,
    totalTravelCost: 5250,
    markup: 10,
    contingency: 5,
    totalEstimatedCost: 145750,
    estimatedStartDate: "2025-05-01",
    estimatedEndDate: "2025-06-30",
    estimatedDuration: 60,
    createdAt: "2025-03-15",
    createdBy: {
      id: 1,
      name: "Amelia Robertson"
    },
    accountingCode: "PRJ25-A1032",
    erpIntegrationStatus: "pending"
  };

  // Labor estimates data
  const laborEstimates = [
    { 
      id: 1, 
      costCode: 20000, 
      taskDescription: "Project Management", 
      roleType: "project_manager", 
      hours: 40, 
      rate: 150, 
      lineTotal: 6000, 
      isHeading: true 
    },
    { 
      id: 2, 
      costCode: 20001, 
      taskDescription: "Project Planning", 
      roleType: "senior_project_manager", 
      hours: 16, 
      rate: 175, 
      lineTotal: 2800, 
      isHeading: false 
    },
    { 
      id: 3, 
      costCode: 20002, 
      taskDescription: "Progress Reporting", 
      roleType: "project_manager", 
      hours: 24, 
      rate: 150, 
      lineTotal: 3600, 
      isHeading: false 
    },
    { 
      id: 4, 
      costCode: 30000, 
      taskDescription: "Engineering", 
      roleType: "principal_engineer", 
      hours: 80, 
      rate: 165, 
      lineTotal: 13200, 
      isHeading: true 
    },
    { 
      id: 5, 
      costCode: 30001, 
      taskDescription: "PLC Programming", 
      roleType: "senior_engineer", 
      hours: 120, 
      rate: 145, 
      lineTotal: 17400, 
      isHeading: false 
    },
    { 
      id: 6, 
      costCode: 30002, 
      taskDescription: "HMI Development", 
      roleType: "engineer", 
      hours: 80, 
      rate: 130, 
      lineTotal: 10400, 
      isHeading: false 
    }
  ];

  // Material items data
  const materialItems = [
    {
      id: 1,
      itemNumber: "PLC-A1500",
      description: "Allen-Bradley ControlLogix PLC",
      manufacturer: "Rockwell Automation",
      model: "1756-L83E",
      quantity: 2,
      unitPrice: 8500,
      extendedPrice: 17000
    },
    {
      id: 2,
      itemNumber: "HMI-P1200",
      description: "Panelview Plus 7 Performance Terminal",
      manufacturer: "Rockwell Automation",
      model: "2711P-T15C22D",
      quantity: 4,
      unitPrice: 4200,
      extendedPrice: 16800
    },
    {
      id: 3,
      itemNumber: "ET-S7200",
      description: "ETHERCAT I/O System",
      manufacturer: "Beckhoff",
      model: "EK1100",
      quantity: 8,
      unitPrice: 1200,
      extendedPrice: 9600
    }
  ];

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Map status to appropriate styles
  const statusConfig = {
    'draft': { variant: 'outline', label: 'Draft' },
    'in_review': { variant: 'default', label: 'In Review' },
    'approved': { variant: 'success', label: 'Approved' },
    'rejected': { variant: 'destructive', label: 'Rejected' },
    'sent_to_client': { variant: 'warning', label: 'Sent to Client' },
    'accepted': { variant: 'success', label: 'Accepted' },
    'declined': { variant: 'destructive', label: 'Declined' }
  }[estimation.status as string] as { variant: 'outline' | 'default' | 'success' | 'destructive' | 'warning', label: string };

  // Format role type for display
  const formatRoleType = (roleType: string) => {
    return roleType
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header with navigation */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
          <div>
            <div className="flex items-center mb-2">
              <Link href="/estimation-sales/estimations">
                <Button variant="ghost" className="p-0 mr-2" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Back
                </Button>
              </Link>
              <h1 className="text-3xl font-bold tracking-tight text-phosphor truncate">
                {estimation.projectName}
              </h1>
              <Badge variant={statusConfig.variant} className="ml-3">
                {statusConfig.label}
              </Badge>
            </div>
            <div className="flex mt-1 space-x-2 text-sm text-static-dark">
              <Link href="/" className="hover:text-phosphor">Dashboard</Link>
              <span>|</span>
              <Link href="/estimation-sales" className="hover:text-phosphor">Estimation & Sales</Link>
              <span>|</span>
              <Link href="/estimation-sales/estimations" className="hover:text-phosphor">Estimations</Link>
              <span>|</span>
              <span className="text-phosphor">{estimation.estimationNumber}</span>
            </div>
          </div>
          <div className="flex mt-4 sm:mt-0 space-x-2">
            <Button variant="outline" size="sm">
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <Button variant="outline" size="sm">
              <Copy className="mr-2 h-4 w-4" />
              Duplicate
            </Button>
            <Button variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button className="bg-phosphor hover:bg-phosphor/90" size="sm">
              <Send className="mr-2 h-4 w-4" />
              Send to Client
            </Button>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="flex items-center pt-6">
              <div className="p-2 bg-primary/10 rounded-full mr-4">
                <DollarSign className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Value</p>
                <h3 className="text-2xl font-bold">{formatCurrency(estimation.totalEstimatedCost)}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center pt-6">
              <div className="p-2 bg-primary/10 rounded-full mr-4">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Labor Hours</p>
                <h3 className="text-2xl font-bold">{estimation.totalLaborHours}</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center pt-6">
              <div className="p-2 bg-primary/10 rounded-full mr-4">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Est. Duration</p>
                <h3 className="text-2xl font-bold">{estimation.estimatedDuration} days</h3>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center pt-6">
              <div className="p-2 bg-primary/10 rounded-full mr-4">
                <Briefcase className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Markup</p>
                <h3 className="text-2xl font-bold">{estimation.markup}%</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for different sections */}
        <Tabs defaultValue="overview" className="mb-8" onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="labor">Labor</TabsTrigger>
            <TabsTrigger value="materials">Materials</TabsTrigger>
            <TabsTrigger value="subcontract">Subcontract</TabsTrigger>
            <TabsTrigger value="erp">ERP Integration</TabsTrigger>
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Details Card */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Project Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Description</h3>
                    <p className="text-static-dark">{estimation.description}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-4">
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Project Name</h4>
                      <p>{estimation.projectName}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Client</h4>
                      <p>{estimation.clientName}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Estimation Number</h4>
                      <p>{estimation.estimationNumber}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Accounting Code</h4>
                      <p>{estimation.accountingCode}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Created By</h4>
                      <p>{estimation.createdBy.name}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Created At</h4>
                      <p>{new Date(estimation.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Estimated Start</h4>
                      <p>{new Date(estimation.estimatedStartDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Estimated End</h4>
                      <p>{new Date(estimation.estimatedEndDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Cost Summary Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Cost Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Labor</span>
                      <span>{formatCurrency(estimation.totalLaborCost)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Materials</span>
                      <span>{formatCurrency(estimation.totalMaterialCost)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Subcontract</span>
                      <span>{formatCurrency(estimation.totalSubcontractCost)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Travel</span>
                      <span>{formatCurrency(estimation.totalTravelCost)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-sm">
                      <span>Subtotal</span>
                      <span>{formatCurrency(
                        estimation.totalLaborCost + 
                        estimation.totalMaterialCost + 
                        estimation.totalSubcontractCost + 
                        estimation.totalTravelCost
                      )}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Markup ({estimation.markup}%)</span>
                      <span>{formatCurrency(
                        (estimation.totalLaborCost + 
                        estimation.totalMaterialCost + 
                        estimation.totalSubcontractCost + 
                        estimation.totalTravelCost) * 
                        (estimation.markup / 100)
                      )}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Contingency ({estimation.contingency}%)</span>
                      <span>{formatCurrency(
                        (estimation.totalLaborCost + 
                        estimation.totalMaterialCost + 
                        estimation.totalSubcontractCost + 
                        estimation.totalTravelCost) * 
                        (estimation.contingency / 100)
                      )}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold">
                      <span>Total</span>
                      <span>{formatCurrency(estimation.totalEstimatedCost)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Labor Tab */}
          <TabsContent value="labor" className="space-y-6 mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Labor Estimates</CardTitle>
                  <CardDescription>Breakdown of labor hours and costs by role</CardDescription>
                </div>
                <Button variant="outline" size="sm">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Labor
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cost Code</TableHead>
                      <TableHead>Task Description</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-right">Hours</TableHead>
                      <TableHead className="text-right">Rate</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {laborEstimates.map((item) => (
                      <TableRow key={item.id} className={item.isHeading ? "font-semibold bg-muted/50" : ""}>
                        <TableCell>{item.costCode}</TableCell>
                        <TableCell>{item.taskDescription}</TableCell>
                        <TableCell>{formatRoleType(item.roleType)}</TableCell>
                        <TableCell className="text-right">{item.hours}</TableCell>
                        <TableCell className="text-right">${item.rate}/hr</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.lineTotal)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold">
                      <TableCell colSpan={3}>Total</TableCell>
                      <TableCell className="text-right">{laborEstimates.reduce((sum, item) => sum + item.hours, 0)}</TableCell>
                      <TableCell></TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(laborEstimates.reduce((sum, item) => sum + item.lineTotal, 0))}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Materials Tab */}
          <TabsContent value="materials" className="space-y-6 mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Material List</CardTitle>
                  <CardDescription>Hardware and equipment required for the project</CardDescription>
                </div>
                <Button variant="outline" size="sm">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Materials
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item #</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Manufacturer</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Extended Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {materialItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.itemNumber}</TableCell>
                        <TableCell>{item.description}</TableCell>
                        <TableCell>{item.manufacturer}</TableCell>
                        <TableCell>{item.model}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.extendedPrice)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold">
                      <TableCell colSpan={4}>Total</TableCell>
                      <TableCell className="text-right">{materialItems.reduce((sum, item) => sum + item.quantity, 0)}</TableCell>
                      <TableCell></TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(materialItems.reduce((sum, item) => sum + item.extendedPrice, 0))}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Subcontract Tab */}
          <TabsContent value="subcontract" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Subcontract & Travel</CardTitle>
                <CardDescription>
                  This section will display subcontractor costs and travel expenses.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-center py-10">
                <div className="text-center">
                  <Users className="h-10 w-10 text-muted-foreground mb-4 mx-auto" />
                  <h3 className="text-lg font-medium mb-2">No Subcontractors Added</h3>
                  <p className="text-muted-foreground mb-4">
                    You haven't added any subcontractors or travel expenses to this estimation yet.
                  </p>
                  <Button>
                    Add Subcontractor
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* ERP Integration Tab */}
          <TabsContent value="erp" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>ERP Integration Status</CardTitle>
                <CardDescription>
                  Integration with Acumatica ERP system for job setup
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Integration Status</span>
                    <Badge variant="outline">Pending</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">ERP Job Number</span>
                    <span className="text-sm">Not assigned yet</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Accounting Code</span>
                    <span className="text-sm">{estimation.accountingCode}</span>
                  </div>
                </div>
                <Separator />
                <Button className="w-full" disabled={estimation.status !== 'approved'}>
                  Export to Acumatica
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Estimation must be approved before it can be exported to ERP
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}