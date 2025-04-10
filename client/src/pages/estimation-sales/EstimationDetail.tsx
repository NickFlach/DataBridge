import React, { useState } from "react";
import { Link, useRoute } from "wouter";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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
  ArrowLeft,
  FileText,
  Download,
  ExternalLink,
  Edit,
  Trash,
  Plus,
  DollarSign,
  CalendarDays,
  User,
  Building,
  Truck,
  Hammer,
  ShoppingCart,
  Plane,
  Clock
} from "lucide-react";

/**
 * EstimationDetail - View and manage a single estimation
 */
export default function EstimationDetail() {
  const [match, params] = useRoute("/estimation-sales/estimations/:id");
  const estimationId = params?.id;
  const [activeTab, setActiveTab] = useState("overview");
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  
  // Fetch estimation details would normally happen here
  // Sample data for a single estimation
  const estimation = {
    id: parseInt(estimationId || "1"),
    number: `EST-2025-00${estimationId || 1}`,
    clientName: "Acme Corporation",
    projectName: "Website Redesign",
    description: "Complete redesign of corporate website including UI/UX overhaul, responsive design implementation, and content management system integration.",
    status: "approved",
    estimatedStartDate: "2025-05-01",
    estimatedEndDate: "2025-07-15",
    createdDate: "2025-04-01",
    modifiedDate: "2025-04-05",
    value: 75000,
    markup: 10,
    contingency: 5,
    accountingCode: "ACM-WEB-2025",
    createdBy: "Sarah Johnson",
    approvedBy: "Michael Reynolds",
    approvedDate: "2025-04-05",
    notes: "Client has requested additional focus on mobile optimization and performance metrics.",
    erpExportStatus: "completed",
    erpExportDate: "2025-04-06"
  };

  // Sample labor estimates
  const laborEstimates = [
    {
      id: 1,
      role: "Project Manager",
      task: "Project Planning & Management",
      hours: 40,
      rate: 150,
      total: 6000
    },
    {
      id: 2,
      role: "UX Designer",
      task: "User Research & Wireframing",
      hours: 60,
      rate: 125,
      total: 7500
    },
    {
      id: 3,
      role: "UI Designer",
      task: "Visual Design & Prototyping",
      hours: 80,
      rate: 125,
      total: 10000
    },
    {
      id: 4,
      role: "Frontend Developer",
      task: "Responsive Frontend Implementation",
      hours: 100,
      rate: 135,
      total: 13500
    },
    {
      id: 5,
      role: "Backend Developer",
      task: "CMS Integration & APIs",
      hours: 70,
      rate: 145,
      total: 10150
    },
    {
      id: 6,
      role: "QA Engineer",
      task: "Testing & Quality Assurance",
      hours: 40,
      rate: 110,
      total: 4400
    }
  ];

  // Sample material items
  const materialItems = [
    {
      id: 1,
      description: "CMS License (Enterprise)",
      quantity: 1,
      unitPrice: 5000,
      total: 5000
    },
    {
      id: 2,
      description: "Stock Photography Package",
      quantity: 1,
      unitPrice: 1200,
      total: 1200
    },
    {
      id: 3,
      description: "Premium Font Licenses",
      quantity: 3,
      unitPrice: 350,
      total: 1050
    }
  ];

  // Sample subcontract items
  const subcontractItems = [
    {
      id: 1,
      vendor: "ContentWriters Inc.",
      description: "Website Content Creation",
      unitPrice: 7500,
      total: 7500
    },
    {
      id: 2,
      vendor: "CloudHosting Solutions",
      description: "Premium Hosting Setup",
      unitPrice: 1800,
      total: 1800
    }
  ];

  // Sample travel expenses
  const travelExpenses = [
    {
      id: 1,
      description: "Client Onsite Meetings - Airfare",
      unitPrice: 850,
      total: 850
    },
    {
      id: 2,
      description: "Client Onsite Meetings - Hotel (3 nights)",
      unitPrice: 750,
      total: 750
    },
    {
      id: 3,
      description: "Client Onsite Meetings - Per Diem",
      unitPrice: 300,
      total: 300
    }
  ];

  // Calculate totals
  const calculatedTotals = {
    laborTotal: laborEstimates.reduce((sum, item) => sum + item.total, 0),
    materialTotal: materialItems.reduce((sum, item) => sum + item.total, 0),
    subcontractTotal: subcontractItems.reduce((sum, item) => sum + item.total, 0),
    travelTotal: travelExpenses.reduce((sum, item) => sum + item.total, 0),
    subtotal: 0,
    markupAmount: 0,
    contingencyAmount: 0,
    grandTotal: 0
  };

  calculatedTotals.subtotal = 
    calculatedTotals.laborTotal + 
    calculatedTotals.materialTotal + 
    calculatedTotals.subcontractTotal + 
    calculatedTotals.travelTotal;
  
  calculatedTotals.markupAmount = calculatedTotals.subtotal * (estimation.markup / 100);
  calculatedTotals.contingencyAmount = calculatedTotals.subtotal * (estimation.contingency / 100);
  calculatedTotals.grandTotal = 
    calculatedTotals.subtotal + 
    calculatedTotals.markupAmount + 
    calculatedTotals.contingencyAmount;

  // Format currency for display
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header with navigation and actions */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6">
          <div>
            <div className="flex items-center mb-2">
              <Link href="/estimation-sales/estimations">
                <Button variant="ghost" className="p-0 mr-2" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Back to Estimations
                </Button>
              </Link>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">
              {estimation.projectName}
            </h1>
            <div className="flex mt-2 space-x-2 text-sm text-static-dark">
              <Link href="/" className="hover:text-phosphor">Dashboard</Link>
              <span>|</span>
              <Link href="/estimation-sales" className="hover:text-phosphor">Estimation & Sales</Link>
              <span>|</span>
              <Link href="/estimation-sales/estimations" className="hover:text-phosphor">Estimations</Link>
              <span>|</span>
              <span className="text-phosphor">{estimation.number}</span>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2 mt-4 md:mt-0">
            <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Export Estimation</DialogTitle>
                  <DialogDescription>
                    Choose a format to export this estimation
                  </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 py-4">
                  <Button variant="outline" className="justify-start" onClick={() => setIsExportDialogOpen(false)}>
                    <FileText className="mr-2 h-4 w-4" />
                    Export as PDF
                  </Button>
                  <Button variant="outline" className="justify-start" onClick={() => setIsExportDialogOpen(false)}>
                    <FileText className="mr-2 h-4 w-4" />
                    Export as Excel
                  </Button>
                  <Button variant="outline" className="justify-start" onClick={() => setIsExportDialogOpen(false)}>
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Send to Client
                  </Button>
                  <Button variant="outline" className="justify-start" onClick={() => setIsExportDialogOpen(false)}>
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Export to ERP
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            
            <Link href={`/estimation-sales/estimations/${estimationId}?edit=true`}>
              <Button>
                <Edit className="mr-2 h-4 w-4" />
                Edit Estimation
              </Button>
            </Link>
          </div>
        </div>

        {/* Status Badge */}
        <div className="mb-6">
          {estimation.status === 'pending' && (
            <Badge variant="outline" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100 text-sm px-3 py-1">Pending Approval</Badge>
          )}
          {estimation.status === 'approved' && (
            <Badge variant="outline" className="bg-green-100 text-green-800 hover:bg-green-100 text-sm px-3 py-1">Approved</Badge>
          )}
          {estimation.status === 'in-progress' && (
            <Badge variant="outline" className="bg-blue-100 text-blue-800 hover:bg-blue-100 text-sm px-3 py-1">In Progress</Badge>
          )}
          {estimation.status === 'completed' && (
            <Badge variant="outline" className="bg-purple-100 text-purple-800 hover:bg-purple-100 text-sm px-3 py-1">Completed</Badge>
          )}
        </div>

        {/* Main content tabs */}
        <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="labor">Labor</TabsTrigger>
            <TabsTrigger value="materials">Materials</TabsTrigger>
            <TabsTrigger value="subcontract">Subcontract</TabsTrigger>
            <TabsTrigger value="travel">Travel</TabsTrigger>
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left column - Estimation Information */}
              <div className="md:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Estimation Information</CardTitle>
                    <CardDescription>Key details about this estimation</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                      <div>
                        <div className="flex items-center mb-1">
                          <User className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Client</p>
                        </div>
                        <p className="text-base">{estimation.clientName}</p>
                      </div>
                      
                      <div>
                        <div className="flex items-center mb-1">
                          <FileText className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Estimation Number</p>
                        </div>
                        <p className="text-base">{estimation.number}</p>
                      </div>
                      
                      <div>
                        <div className="flex items-center mb-1">
                          <CalendarDays className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Estimated Timeline</p>
                        </div>
                        <p className="text-base">
                          {formatDate(estimation.estimatedStartDate)} - {formatDate(estimation.estimatedEndDate)}
                        </p>
                      </div>
                      
                      <div>
                        <div className="flex items-center mb-1">
                          <Clock className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Created On</p>
                        </div>
                        <p className="text-base">{formatDate(estimation.createdDate)}</p>
                      </div>
                      
                      <div className="md:col-span-2">
                        <div className="flex items-center mb-1">
                          <FileText className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Project Description</p>
                        </div>
                        <p className="text-base">{estimation.description}</p>
                      </div>
                      
                      <div>
                        <div className="flex items-center mb-1">
                          <User className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Created By</p>
                        </div>
                        <p className="text-base">{estimation.createdBy}</p>
                      </div>
                      
                      <div>
                        <div className="flex items-center mb-1">
                          <User className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Approved By</p>
                        </div>
                        <p className="text-base">
                          {estimation.approvedBy || 'Pending Approval'}
                          {estimation.approvedDate && ` (${formatDate(estimation.approvedDate)})`}
                        </p>
                      </div>
                      
                      <div>
                        <div className="flex items-center mb-1">
                          <Building className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Accounting Code</p>
                        </div>
                        <p className="text-base">{estimation.accountingCode}</p>
                      </div>
                      
                      <div>
                        <div className="flex items-center mb-1">
                          <ExternalLink className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">ERP Export Status</p>
                        </div>
                        <div className="flex items-center">
                          <p className="text-base">{estimation.erpExportStatus || 'Not Exported'}</p>
                          {estimation.erpExportDate && (
                            <Badge variant="outline" className="ml-2 text-xs">
                              {formatDate(estimation.erpExportDate)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {estimation.notes && (
                      <div className="mt-6">
                        <div className="flex items-center mb-1">
                          <FileText className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm font-medium text-static-dark">Notes</p>
                        </div>
                        <p className="text-base bg-muted p-3 rounded-md text-static">{estimation.notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
              
              {/* Right column - Financial Summary */}
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>Financial Summary</CardTitle>
                    <CardDescription>Estimation totals and pricing</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <Hammer className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm text-static-dark">Labor</p>
                        </div>
                        <p className="text-sm font-medium">{formatCurrency(calculatedTotals.laborTotal)}</p>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <ShoppingCart className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm text-static-dark">Materials</p>
                        </div>
                        <p className="text-sm font-medium">{formatCurrency(calculatedTotals.materialTotal)}</p>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <Truck className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm text-static-dark">Subcontract</p>
                        </div>
                        <p className="text-sm font-medium">{formatCurrency(calculatedTotals.subcontractTotal)}</p>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <Plane className="h-4 w-4 mr-2 text-static-dark" />
                          <p className="text-sm text-static-dark">Travel</p>
                        </div>
                        <p className="text-sm font-medium">{formatCurrency(calculatedTotals.travelTotal)}</p>
                      </div>
                      
                      <Separator />
                      
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-static-dark">Subtotal</p>
                        <p className="text-sm font-medium">{formatCurrency(calculatedTotals.subtotal)}</p>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-static-dark">Markup ({estimation.markup}%)</p>
                        <p className="text-sm font-medium">{formatCurrency(calculatedTotals.markupAmount)}</p>
                      </div>
                      
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-static-dark">Contingency ({estimation.contingency}%)</p>
                        <p className="text-sm font-medium">{formatCurrency(calculatedTotals.contingencyAmount)}</p>
                      </div>
                      
                      <Separator />
                      
                      <div className="flex justify-between items-center pt-2">
                        <p className="text-base font-semibold">Total</p>
                        <p className="text-xl font-bold text-phosphor">{formatCurrency(calculatedTotals.grandTotal)}</p>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-center">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline">View Detailed Breakdown</Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl">
                        <DialogHeader>
                          <DialogTitle>Detailed Cost Breakdown</DialogTitle>
                          <DialogDescription>
                            Complete financial breakdown for {estimation.projectName}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
                          {/* Labor breakdown */}
                          <div>
                            <h3 className="text-lg font-semibold mb-2">Labor ({formatCurrency(calculatedTotals.laborTotal)})</h3>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Role</TableHead>
                                  <TableHead>Task</TableHead>
                                  <TableHead className="text-right">Hours</TableHead>
                                  <TableHead className="text-right">Rate</TableHead>
                                  <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {laborEstimates.map((item) => (
                                  <TableRow key={item.id}>
                                    <TableCell>{item.role}</TableCell>
                                    <TableCell>{item.task}</TableCell>
                                    <TableCell className="text-right">{item.hours}</TableCell>
                                    <TableCell className="text-right">${item.rate}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                          
                          {/* Materials breakdown */}
                          <div>
                            <h3 className="text-lg font-semibold mb-2">Materials ({formatCurrency(calculatedTotals.materialTotal)})</h3>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Description</TableHead>
                                  <TableHead className="text-right">Quantity</TableHead>
                                  <TableHead className="text-right">Unit Price</TableHead>
                                  <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {materialItems.map((item) => (
                                  <TableRow key={item.id}>
                                    <TableCell>{item.description}</TableCell>
                                    <TableCell className="text-right">{item.quantity}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                          
                          {/* Subcontract breakdown */}
                          <div>
                            <h3 className="text-lg font-semibold mb-2">Subcontract ({formatCurrency(calculatedTotals.subcontractTotal)})</h3>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Vendor</TableHead>
                                  <TableHead>Description</TableHead>
                                  <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {subcontractItems.map((item) => (
                                  <TableRow key={item.id}>
                                    <TableCell>{item.vendor}</TableCell>
                                    <TableCell>{item.description}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                          
                          {/* Travel breakdown */}
                          <div>
                            <h3 className="text-lg font-semibold mb-2">Travel ({formatCurrency(calculatedTotals.travelTotal)})</h3>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Description</TableHead>
                                  <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {travelExpenses.map((item) => (
                                  <TableRow key={item.id}>
                                    <TableCell>{item.description}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                          
                          {/* Summary calculations */}
                          <div className="bg-muted p-4 rounded-md">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="text-sm text-static-dark">Subtotal:</div>
                              <div className="text-sm font-medium text-right">{formatCurrency(calculatedTotals.subtotal)}</div>
                              
                              <div className="text-sm text-static-dark">Markup ({estimation.markup}%):</div>
                              <div className="text-sm font-medium text-right">{formatCurrency(calculatedTotals.markupAmount)}</div>
                              
                              <div className="text-sm text-static-dark">Contingency ({estimation.contingency}%):</div>
                              <div className="text-sm font-medium text-right">{formatCurrency(calculatedTotals.contingencyAmount)}</div>
                              
                              <div className="text-base font-bold">Total:</div>
                              <div className="text-base font-bold text-right text-phosphor">{formatCurrency(calculatedTotals.grandTotal)}</div>
                            </div>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </CardFooter>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          {/* Labor Tab */}
          <TabsContent value="labor" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Labor Estimates</CardTitle>
                  <CardDescription>
                    Estimated labor hours and costs by role and task
                  </CardDescription>
                </div>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Labor Item
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead>Task</TableHead>
                      <TableHead className="text-right">Hours</TableHead>
                      <TableHead className="text-right">Rate</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {laborEstimates.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.role}</TableCell>
                        <TableCell>{item.task}</TableCell>
                        <TableCell className="text-right">{item.hours}</TableCell>
                        <TableCell className="text-right">${item.rate}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button variant="ghost" size="icon">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                <div className="mt-6 flex justify-between items-center">
                  <p className="text-sm text-static-dark">
                    Total Labor: {laborEstimates.reduce((sum, item) => sum + item.hours, 0)} hours
                  </p>
                  <p className="text-base font-semibold">
                    Total Cost: {formatCurrency(calculatedTotals.laborTotal)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Materials Tab */}
          <TabsContent value="materials" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Material Items</CardTitle>
                  <CardDescription>
                    Materials, equipment, and other purchased items
                  </CardDescription>
                </div>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Material
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {materialItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.description}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button variant="ghost" size="icon">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                <div className="mt-6 flex justify-end">
                  <p className="text-base font-semibold">
                    Total Materials: {formatCurrency(calculatedTotals.materialTotal)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Subcontract Tab */}
          <TabsContent value="subcontract" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Subcontract Items</CardTitle>
                  <CardDescription>
                    Third-party services and contractor costs
                  </CardDescription>
                </div>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Subcontract
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subcontractItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.vendor}</TableCell>
                        <TableCell>{item.description}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button variant="ghost" size="icon">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                <div className="mt-6 flex justify-end">
                  <p className="text-base font-semibold">
                    Total Subcontract: {formatCurrency(calculatedTotals.subcontractTotal)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Travel Tab */}
          <TabsContent value="travel" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Travel Expenses</CardTitle>
                  <CardDescription>
                    Estimated travel and related expenses
                  </CardDescription>
                </div>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Travel Expense
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {travelExpenses.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.description}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end space-x-2">
                            <Button variant="ghost" size="icon">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive">
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                
                <div className="mt-6 flex justify-end">
                  <p className="text-base font-semibold">
                    Total Travel: {formatCurrency(calculatedTotals.travelTotal)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}