import React, { useState } from "react";
import { useLocation } from "wouter";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DatePicker } from "@/components/ui/date-picker";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  FileStack,
  Plus,
  Trash,
  DollarSign,
  CalendarRange,
  Building,
  User,
  Save,
  CheckSquare,
  PercentIcon,
  HelpCircle
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

/**
 * NewEstimation - Create a new estimation
 */
export default function NewEstimation() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("details");

  // Define the form schema
  const formSchema = z.object({
    projectName: z.string().min(2, {
      message: "Project name must be at least 2 characters.",
    }),
    clientName: z.string().min(2, {
      message: "Client name is required.",
    }),
    description: z.string().optional(),
    estimatedStartDate: z.date({
      required_error: "Start date is required",
    }),
    estimatedEndDate: z.date({
      required_error: "End date is required",
    }),
    accountingCode: z.string().optional(),
    markup: z.coerce.number().min(0).max(100).default(10),
    contingency: z.coerce.number().min(0).max(50).default(5),
    notes: z.string().optional(),
  });

  // Form for estimation details
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      projectName: "",
      clientName: "",
      description: "",
      markup: 10,
      contingency: 5,
      accountingCode: "",
      notes: "",
    },
  });

  // Labor estimates
  const [laborItems, setLaborItems] = useState([
    {
      id: 1,
      role: "Project Manager",
      task: "Project Planning & Management",
      hours: 40,
      rate: 150,
    },
  ]);

  // Material items
  const [materialItems, setMaterialItems] = useState([
    {
      id: 1,
      description: "",
      quantity: 1,
      unitPrice: 0,
    },
  ]);

  // Subcontract items
  const [subcontractItems, setSubcontractItems] = useState([
    {
      id: 1,
      vendor: "",
      description: "",
      unitPrice: 0,
    },
  ]);

  // Travel expenses
  const [travelExpenses, setTravelExpenses] = useState([
    {
      id: 1,
      description: "",
      unitPrice: 0,
    },
  ]);

  // Add new labor item
  const addLaborItem = () => {
    const newId = laborItems.length > 0 ? Math.max(...laborItems.map(item => item.id)) + 1 : 1;
    setLaborItems([...laborItems, {
      id: newId,
      role: "",
      task: "",
      hours: 0,
      rate: 0,
    }]);
  };

  // Remove labor item
  const removeLaborItem = (id: number) => {
    setLaborItems(laborItems.filter(item => item.id !== id));
  };

  // Update labor item
  const updateLaborItem = (id: number, field: string, value: any) => {
    setLaborItems(laborItems.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  // Add new material item
  const addMaterialItem = () => {
    const newId = materialItems.length > 0 ? Math.max(...materialItems.map(item => item.id)) + 1 : 1;
    setMaterialItems([...materialItems, {
      id: newId,
      description: "",
      quantity: 1,
      unitPrice: 0,
    }]);
  };

  // Remove material item
  const removeMaterialItem = (id: number) => {
    setMaterialItems(materialItems.filter(item => item.id !== id));
  };

  // Update material item
  const updateMaterialItem = (id: number, field: string, value: any) => {
    setMaterialItems(materialItems.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  // Add new subcontract item
  const addSubcontractItem = () => {
    const newId = subcontractItems.length > 0 ? Math.max(...subcontractItems.map(item => item.id)) + 1 : 1;
    setSubcontractItems([...subcontractItems, {
      id: newId,
      vendor: "",
      description: "",
      unitPrice: 0,
    }]);
  };

  // Remove subcontract item
  const removeSubcontractItem = (id: number) => {
    setSubcontractItems(subcontractItems.filter(item => item.id !== id));
  };

  // Update subcontract item
  const updateSubcontractItem = (id: number, field: string, value: any) => {
    setSubcontractItems(subcontractItems.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  // Add new travel expense
  const addTravelExpense = () => {
    const newId = travelExpenses.length > 0 ? Math.max(...travelExpenses.map(item => item.id)) + 1 : 1;
    setTravelExpenses([...travelExpenses, {
      id: newId,
      description: "",
      unitPrice: 0,
    }]);
  };

  // Remove travel expense
  const removeTravelExpense = (id: number) => {
    setTravelExpenses(travelExpenses.filter(item => item.id !== id));
  };

  // Update travel expense
  const updateTravelExpense = (id: number, field: string, value: any) => {
    setTravelExpenses(travelExpenses.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  // Calculate totals
  const calculateTotals = () => {
    const laborTotal = laborItems.reduce((sum, item) => sum + (item.hours * item.rate), 0);
    
    const materialTotal = materialItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    
    const subcontractTotal = subcontractItems.reduce((sum, item) => sum + item.unitPrice, 0);
    
    const travelTotal = travelExpenses.reduce((sum, item) => sum + item.unitPrice, 0);
    
    const subtotal = laborTotal + materialTotal + subcontractTotal + travelTotal;
    
    const markup = subtotal * (form.watch('markup') / 100);
    
    const contingency = subtotal * (form.watch('contingency') / 100);
    
    const grandTotal = subtotal + markup + contingency;
    
    return {
      laborTotal,
      materialTotal,
      subcontractTotal,
      travelTotal,
      subtotal,
      markup,
      contingency,
      grandTotal
    };
  };

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Submit handler
  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    // Combine form data with item data
    const estimationData = {
      ...data,
      laborItems: laborItems,
      materialItems: materialItems,
      subcontractItems: subcontractItems,
      travelExpenses: travelExpenses,
      totals: calculateTotals()
    };
    
    try {
      // In a real app, this would be an API call to save the data
      console.log("Submitting estimation:", estimationData);
      
      const response = await fetch('/api/estimation-sales/estimations', {
        method: 'POST',
        body: JSON.stringify(estimationData)
      });
      
      if (response.ok) {
        // Navigate to the new estimation
        const result = await response.json();
        setLocation(`/estimation-sales/estimations/${result.id}`);
      } else {
        console.error("Error creating estimation");
      }
    } catch (error) {
      console.error("Error submitting estimation:", error);
    }
  };

  const totals = calculateTotals();

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6">
          <div>
            <div className="flex items-center mb-2">
              <Button 
                variant="ghost" 
                className="p-0 mr-2" 
                size="sm"
                onClick={() => setLocation("/estimation-sales/estimations")}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Estimations
              </Button>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">
              Create New Estimation
            </h1>
            <div className="flex mt-2 space-x-2 text-sm text-static-dark">
              <a href="/" className="hover:text-phosphor">Dashboard</a>
              <span>|</span>
              <a href="/estimation-sales" className="hover:text-phosphor">Estimation & Sales</a>
              <span>|</span>
              <a href="/estimation-sales/estimations" className="hover:text-phosphor">Estimations</a>
              <span>|</span>
              <span className="text-phosphor">New Estimation</span>
            </div>
          </div>
        </div>

        {/* Main Form */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {/* Tabs for different sections */}
            <Tabs defaultValue="details" value={activeTab} onValueChange={setActiveTab} className="mb-6">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="labor">Labor</TabsTrigger>
                <TabsTrigger value="materials">Materials</TabsTrigger>
                <TabsTrigger value="subcontract">Subcontract</TabsTrigger>
                <TabsTrigger value="travel">Travel</TabsTrigger>
              </TabsList>
              
              {/* Details Tab */}
              <TabsContent value="details" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Estimation Details</CardTitle>
                    <CardDescription>
                      Basic information about the project and client
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="projectName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Project Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Website Redesign" {...field} />
                            </FormControl>
                            <FormDescription>
                              The name of the project being estimated
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="clientName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Client Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Acme Corporation" {...field} />
                            </FormControl>
                            <FormDescription>
                              The client or company requesting the work
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="estimatedStartDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Estimated Start Date</FormLabel>
                            <DatePicker
                              date={field.value}
                              setDate={field.onChange}
                            />
                            <FormDescription>
                              When the project is expected to begin
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="estimatedEndDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Estimated End Date</FormLabel>
                            <DatePicker
                              date={field.value}
                              setDate={field.onChange}
                            />
                            <FormDescription>
                              When the project is expected to complete
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="accountingCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Accounting Code</FormLabel>
                            <FormControl>
                              <Input placeholder="ACCT-001" {...field} />
                            </FormControl>
                            <FormDescription>
                              Optional code for accounting purposes
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="markup"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Markup (%)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min={0} 
                                  max={100} 
                                  {...field} 
                                />
                              </FormControl>
                              <FormDescription>
                                Profit percentage
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="contingency"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Contingency (%)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min={0} 
                                  max={50} 
                                  {...field} 
                                />
                              </FormControl>
                              <FormDescription>
                                Risk buffer
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Project Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe the project scope and objectives..." 
                              className="min-h-[100px]"
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription>
                            Detailed description of the project scope
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notes</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Additional notes or comments..." 
                              className="min-h-[80px]"
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription>
                            Optional notes about the estimation
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* Labor Tab */}
              <TabsContent value="labor" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Labor Estimates</CardTitle>
                    <CardDescription>
                      Estimate labor hours and costs by role and task
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {laborItems.map((item, index) => (
                      <div key={item.id} className="grid grid-cols-1 md:grid-cols-6 gap-4 pb-4 border-b border-obsidian-light">
                        <div className="md:col-span-2 space-y-2">
                          <label className="text-sm font-medium">Role</label>
                          <Select
                            value={item.role || ""}
                            onValueChange={(value) => updateLaborItem(item.id, "role", value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Project Manager">Project Manager</SelectItem>
                              <SelectItem value="Engineer">Engineer</SelectItem>
                              <SelectItem value="Designer">Designer</SelectItem>
                              <SelectItem value="Developer">Developer</SelectItem>
                              <SelectItem value="QA Engineer">QA Engineer</SelectItem>
                              <SelectItem value="UX Designer">UX Designer</SelectItem>
                              <SelectItem value="Technical Writer">Technical Writer</SelectItem>
                            </SelectContent>
                          </Select>
                          
                          <label className="text-sm font-medium mt-4">Task Description</label>
                          <Input
                            placeholder="Task description"
                            value={item.task || ""}
                            onChange={(e) => updateLaborItem(item.id, "task", e.target.value)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Hours</label>
                          <Input
                            type="number"
                            min={0}
                            value={item.hours || ""}
                            onChange={(e) => updateLaborItem(item.id, "hours", parseInt(e.target.value) || 0)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Hourly Rate ($)</label>
                          <Input
                            type="number"
                            min={0}
                            value={item.rate || ""}
                            onChange={(e) => updateLaborItem(item.id, "rate", parseInt(e.target.value) || 0)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Total</label>
                          <Input
                            disabled
                            value={formatCurrency(item.hours * item.rate)}
                          />
                        </div>
                        
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => removeLaborItem(item.id)}
                            disabled={laborItems.length <= 1}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addLaborItem}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Labor Item
                    </Button>
                    
                    <div className="mt-4 flex justify-end">
                      <div className="bg-muted p-4 rounded-md">
                        <div className="text-sm font-medium">
                          Total Labor Cost: {formatCurrency(totals.laborTotal)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* Materials Tab */}
              <TabsContent value="materials" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Material Items</CardTitle>
                    <CardDescription>
                      Materials, equipment, and other purchased items
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {materialItems.map((item) => (
                      <div key={item.id} className="grid grid-cols-1 md:grid-cols-5 gap-4 pb-4 border-b border-obsidian-light">
                        <div className="md:col-span-2 space-y-2">
                          <label className="text-sm font-medium">Description</label>
                          <Input
                            placeholder="Item description"
                            value={item.description || ""}
                            onChange={(e) => updateMaterialItem(item.id, "description", e.target.value)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Quantity</label>
                          <Input
                            type="number"
                            min={1}
                            value={item.quantity || ""}
                            onChange={(e) => updateMaterialItem(item.id, "quantity", parseInt(e.target.value) || 0)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Unit Price ($)</label>
                          <Input
                            type="number"
                            min={0}
                            value={item.unitPrice || ""}
                            onChange={(e) => updateMaterialItem(item.id, "unitPrice", parseInt(e.target.value) || 0)}
                          />
                        </div>
                        
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => removeMaterialItem(item.id)}
                            disabled={materialItems.length <= 1}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addMaterialItem}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Material Item
                    </Button>
                    
                    <div className="mt-4 flex justify-end">
                      <div className="bg-muted p-4 rounded-md">
                        <div className="text-sm font-medium">
                          Total Materials Cost: {formatCurrency(totals.materialTotal)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* Subcontract Tab */}
              <TabsContent value="subcontract" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Subcontract Items</CardTitle>
                    <CardDescription>
                      Third-party services and contractor costs
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {subcontractItems.map((item) => (
                      <div key={item.id} className="grid grid-cols-1 md:grid-cols-4 gap-4 pb-4 border-b border-obsidian-light">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Vendor</label>
                          <Input
                            placeholder="Vendor name"
                            value={item.vendor || ""}
                            onChange={(e) => updateSubcontractItem(item.id, "vendor", e.target.value)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Description</label>
                          <Input
                            placeholder="Service description"
                            value={item.description || ""}
                            onChange={(e) => updateSubcontractItem(item.id, "description", e.target.value)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Cost ($)</label>
                          <Input
                            type="number"
                            min={0}
                            value={item.unitPrice || ""}
                            onChange={(e) => updateSubcontractItem(item.id, "unitPrice", parseInt(e.target.value) || 0)}
                          />
                        </div>
                        
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => removeSubcontractItem(item.id)}
                            disabled={subcontractItems.length <= 1}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addSubcontractItem}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Subcontract Item
                    </Button>
                    
                    <div className="mt-4 flex justify-end">
                      <div className="bg-muted p-4 rounded-md">
                        <div className="text-sm font-medium">
                          Total Subcontract Cost: {formatCurrency(totals.subcontractTotal)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* Travel Tab */}
              <TabsContent value="travel" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Travel Expenses</CardTitle>
                    <CardDescription>
                      Estimated travel and related expenses
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {travelExpenses.map((item) => (
                      <div key={item.id} className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4 border-b border-obsidian-light">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Description</label>
                          <Input
                            placeholder="Expense description"
                            value={item.description || ""}
                            onChange={(e) => updateTravelExpense(item.id, "description", e.target.value)}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Cost ($)</label>
                          <Input
                            type="number"
                            min={0}
                            value={item.unitPrice || ""}
                            onChange={(e) => updateTravelExpense(item.id, "unitPrice", parseInt(e.target.value) || 0)}
                          />
                        </div>
                        
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => removeTravelExpense(item.id)}
                            disabled={travelExpenses.length <= 1}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addTravelExpense}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Travel Expense
                    </Button>
                    
                    <div className="mt-4 flex justify-end">
                      <div className="bg-muted p-4 rounded-md">
                        <div className="text-sm font-medium">
                          Total Travel Cost: {formatCurrency(totals.travelTotal)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
            
            {/* Summary and Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="md:col-span-2">
                <div className="flex gap-4">
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => setLocation("/estimation-sales/estimations")}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    <Save className="mr-2 h-4 w-4" />
                    Save Estimation
                  </Button>
                </div>
              </div>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle>Estimation Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-static-dark">Labor:</span>
                      <span>{formatCurrency(totals.laborTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-static-dark">Materials:</span>
                      <span>{formatCurrency(totals.materialTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-static-dark">Subcontract:</span>
                      <span>{formatCurrency(totals.subcontractTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-static-dark">Travel:</span>
                      <span>{formatCurrency(totals.travelTotal)}</span>
                    </div>
                    
                    <Separator />
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-static-dark">Subtotal:</span>
                      <span>{formatCurrency(totals.subtotal)}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-static-dark">
                        Markup ({form.watch('markup')}%):
                      </span>
                      <span>{formatCurrency(totals.markup)}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-sm text-static-dark">
                        Contingency ({form.watch('contingency')}%):
                      </span>
                      <span>{formatCurrency(totals.contingency)}</span>
                    </div>
                    
                    <Separator />
                    
                    <div className="flex justify-between font-bold">
                      <span>Total:</span>
                      <span className="text-phosphor">
                        {formatCurrency(totals.grandTotal)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </form>
        </Form>
      </div>
    </Layout>
  );
}