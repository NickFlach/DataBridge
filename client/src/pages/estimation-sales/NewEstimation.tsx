import React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRouter } from "wouter";
import { Link } from "wouter";
import { Layout } from "../../components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Plus, Trash } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { queryClient } from "../../lib/queryClient";
import { apiRequest } from "../../lib/queryClient";

// Define the form schema with Zod
const formSchema = z.object({
  projectName: z.string().min(2, "Project name must be at least 2 characters"),
  clientName: z.string().min(2, "Client name must be at least 2 characters"),
  estimationNumber: z.string().min(2, "Estimation number must be at least 2 characters"),
  description: z.string().optional(),
  estimatedStartDate: z.string().optional(),
  estimatedEndDate: z.string().optional(),
  markup: z.coerce.number().min(0).max(100).default(10),
  contingency: z.coerce.number().min(0).max(100).default(5),
  accountingCode: z.string().optional(),
});

// Define the type based on the schema
type FormValues = z.infer<typeof formSchema>;

/**
 * NewEstimation - Create a new client estimation
 */
export default function NewEstimation() {
  const [, navigate] = useRouter();

  // Define default values for the form
  const defaultValues: Partial<FormValues> = {
    markup: 10,
    contingency: 5,
    estimationNumber: `EST-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
  };

  // Initialize the form
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  // Handle form submission
  async function onSubmit(values: FormValues) {
    try {
      // Submit the new estimation
      const response = await apiRequest('/api/estimation-sales/estimations', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      
      // Show success message
      toast({
        title: "Estimation Created",
        description: "Your new estimation has been created successfully.",
      });

      // Invalidate the estimations query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/estimation-sales/estimations'] });
      
      // Navigate to the new estimation
      navigate(`/estimation-sales/estimations/${response.id}`);
    } catch (error) {
      console.error('Error creating estimation:', error);
      
      // Show error message
      toast({
        title: "Error",
        description: "Failed to create estimation. Please try again.",
        variant: "destructive",
      });
    }
  }

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header with navigation */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <div className="flex items-center mb-2">
              <Link href="/estimation-sales/estimations">
                <Button variant="ghost" className="p-0 mr-2" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Back
                </Button>
              </Link>
              <h1 className="text-3xl font-bold tracking-tight text-phosphor">New Estimation</h1>
            </div>
            <div className="flex mt-1 space-x-2 text-sm text-static-dark">
              <Link href="/" className="hover:text-phosphor">Dashboard</Link>
              <span>|</span>
              <Link href="/estimation-sales" className="hover:text-phosphor">Estimation & Sales</Link>
              <span>|</span>
              <Link href="/estimation-sales/estimations" className="hover:text-phosphor">Estimations</Link>
              <span>|</span>
              <span className="text-phosphor">New</span>
            </div>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>
                  Enter the basic details of your estimation
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="projectName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter project name" {...field} />
                        </FormControl>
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
                          <Input placeholder="Enter client name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="estimationNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Estimation Number</FormLabel>
                        <FormControl>
                          <Input placeholder="EST-YYYY-XXX" {...field} />
                        </FormControl>
                        <FormDescription>
                          Auto-generated, but you can change it if needed.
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
                          <Input placeholder="Enter accounting code (optional)" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter a detailed description of the project" 
                          className="min-h-[100px]" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Timeline & Financials</CardTitle>
                <CardDescription>
                  Set the timeline and financial parameters for this estimation
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="estimatedStartDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Estimated Start Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="estimatedEndDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Estimated End Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="markup"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Markup Percentage (%)</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" max="100" {...field} />
                        </FormControl>
                        <FormDescription>
                          The percentage markup applied to the cost of materials and labor.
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
                        <FormLabel>Contingency Percentage (%)</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" max="100" {...field} />
                        </FormControl>
                        <FormDescription>
                          Additional percentage to account for unforeseen expenses.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end space-x-4">
              <Button variant="outline" type="button" onClick={() => navigate('/estimation-sales/estimations')}>
                Cancel
              </Button>
              <Button className="bg-phosphor hover:bg-phosphor/90" type="submit">
                Create Estimation
              </Button>
            </div>
          </form>
        </Form>
        
        <div className="text-center text-static-dark text-sm mt-8">
          <p>After creating the basic estimation, you'll be able to add labor, materials, and subcontract details.</p>
        </div>
      </div>
    </Layout>
  );
}