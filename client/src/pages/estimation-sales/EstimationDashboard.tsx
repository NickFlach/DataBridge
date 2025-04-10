import React from "react";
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
  Cell,
  Legend,
} from "recharts";
import { 
  LayoutDashboard, 
  FileText, 
  DollarSign, 
  Users, 
  TrendingUp, 
  Clock, 
  ArrowUpRight,
  Link as LinkIcon,
  FileSpreadsheet,
  Building,
  CalendarRange
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

/**
 * EstimationDashboard - Main dashboard for Estimation & Sales module
 */
export default function EstimationDashboard() {
  // Sample data for estimations overview
  const estimationData = {
    total: 12,
    pending: 5,
    approved: 4,
    inProgress: 2,
    completed: 1,
    totalValue: 856750.00
  };

  // Sample data for status breakdown
  const statusData = [
    { name: 'Pending', value: estimationData.pending },
    { name: 'Approved', value: estimationData.approved },
    { name: 'In Progress', value: estimationData.inProgress },
    { name: 'Completed', value: estimationData.completed }
  ];

  // Sample data for monthly estimation values
  const monthlyData = [
    { name: 'Jan', value: 65000 },
    { name: 'Feb', value: 120000 },
    { name: 'Mar', value: 85000 },
    { name: 'Apr', value: 210000 },
    { name: 'May', value: 176750 },
    { name: 'Jun', value: 200000 }
  ];

  // Recent estimations data
  const recentEstimations = [
    {
      id: 1,
      number: 'EST-2025-001',
      client: 'Acme Corporation',
      project: 'Website Redesign',
      status: 'approved',
      value: 75000,
      date: '2025-04-01'
    },
    {
      id: 2,
      number: 'EST-2025-002',
      client: 'TechSmart Solutions',
      project: 'Mobile App Development',
      status: 'pending',
      value: 120000,
      date: '2025-04-03'
    },
    {
      id: 3,
      number: 'EST-2025-003',
      client: 'Global Industries',
      project: 'ERP Integration',
      status: 'in-progress',
      value: 95000,
      date: '2025-04-05'
    }
  ];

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
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">Estimation & Sales Dashboard</h1>
            <div className="flex mt-2 space-x-2 text-sm text-static-dark">
              <Link href="/" className="hover:text-phosphor">Dashboard</Link>
              <span>|</span>
              <Link href="/estimation-sales" className="text-phosphor">Estimation & Sales</Link>
            </div>
          </div>
          <Link href="/estimation-sales/estimations/new">
            <Button className="bg-phosphor hover:bg-phosphor/90">New Estimation</Button>
          </Link>
        </div>

        {/* Dashboard Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-static-dark">Total Estimations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold">{estimationData.total}</div>
                <FileText className="h-8 w-8 text-phosphor opacity-80" />
              </div>
              <p className="text-xs text-static-dark mt-2">
                Across all projects and clients
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-static-dark">Total Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold">{formatCurrency(estimationData.totalValue)}</div>
                <DollarSign className="h-8 w-8 text-phosphor opacity-80" />
              </div>
              <p className="text-xs text-static-dark mt-2">
                Combined value of all estimations
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-static-dark">Approval Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold">
                  {Math.round((estimationData.approved / (estimationData.pending + estimationData.approved)) * 100)}%
                </div>
                <TrendingUp className="h-8 w-8 text-phosphor opacity-80" />
              </div>
              <p className="text-xs text-static-dark mt-2">
                Of submitted estimations
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-static-dark">Pending Approval</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold">{estimationData.pending}</div>
                <Clock className="h-8 w-8 text-phosphor opacity-80" />
              </div>
              <p className="text-xs text-static-dark mt-2">
                Estimations awaiting approval
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Estimation Value</CardTitle>
              <CardDescription>Value of estimations by month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyData}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis 
                      tickFormatter={(value) => 
                        new Intl.NumberFormat('en-US', {
                          notation: 'compact',
                          compactDisplay: 'short',
                          style: 'currency',
                          currency: 'USD',
                          maximumFractionDigits: 0
                        }).format(value)
                      } 
                    />
                    <Tooltip 
                      formatter={(value) => [formatCurrency(value as number), "Value"]} 
                    />
                    <Bar dataKey="value" fill="#4C7DE7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Estimation Status Breakdown</CardTitle>
              <CardDescription>Distribution of estimations by status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend />
                    <Tooltip formatter={(value) => [`${value} estimations`, 'Count']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Estimations */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Recent Estimations</CardTitle>
                <CardDescription>Latest estimation activity</CardDescription>
              </div>
              <Link href="/estimation-sales/estimations">
                <Button variant="outline" size="sm">
                  View All
                  <ArrowUpRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-static-dark text-xs">
                    <th className="text-left py-3 px-4 font-medium">Estimation #</th>
                    <th className="text-left py-3 px-4 font-medium">Project</th>
                    <th className="text-left py-3 px-4 font-medium">Client</th>
                    <th className="text-left py-3 px-4 font-medium">Date</th>
                    <th className="text-left py-3 px-4 font-medium">Value</th>
                    <th className="text-left py-3 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEstimations.map((estimation) => (
                    <tr key={estimation.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4">
                        <Link href={`/estimation-sales/estimations/${estimation.id}`}>
                          <span className="text-phosphor hover:underline font-medium">
                            {estimation.number}
                          </span>
                        </Link>
                      </td>
                      <td className="py-3 px-4">{estimation.project}</td>
                      <td className="py-3 px-4">{estimation.client}</td>
                      <td className="py-3 px-4">{formatDate(estimation.date)}</td>
                      <td className="py-3 px-4">{formatCurrency(estimation.value)}</td>
                      <td className="py-3 px-4">
                        {estimation.status === 'pending' && (
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Pending</Badge>
                        )}
                        {estimation.status === 'approved' && (
                          <Badge variant="outline" className="bg-green-100 text-green-800 hover:bg-green-100">Approved</Badge>
                        )}
                        {estimation.status === 'in-progress' && (
                          <Badge variant="outline" className="bg-blue-100 text-blue-800 hover:bg-blue-100">In Progress</Badge>
                        )}
                        {estimation.status === 'completed' && (
                          <Badge variant="outline" className="bg-purple-100 text-purple-800 hover:bg-purple-100">Completed</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <div>
          <h2 className="text-xl font-semibold mb-4 text-phosphor">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/estimation-sales/estimations">
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="flex flex-col items-center p-6">
                  <FileText className="h-10 w-10 mb-4 text-phosphor" />
                  <CardTitle className="text-center text-base">View All Estimations</CardTitle>
                </CardContent>
              </Card>
            </Link>
            
            <Link href="/estimation-sales/estimations/new">
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="flex flex-col items-center p-6">
                  <FileSpreadsheet className="h-10 w-10 mb-4 text-phosphor" />
                  <CardTitle className="text-center text-base">Create New Estimation</CardTitle>
                </CardContent>
              </Card>
            </Link>
            
            <Link href="/estimation-sales/erp">
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="flex flex-col items-center p-6">
                  <Building className="h-10 w-10 mb-4 text-phosphor" />
                  <CardTitle className="text-center text-base">Manage ERP Integration</CardTitle>
                </CardContent>
              </Card>
            </Link>
            
            <Link href="/project-management">
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="flex flex-col items-center p-6">
                  <CalendarRange className="h-10 w-10 mb-4 text-phosphor" />
                  <CardTitle className="text-center text-base">Go to Project Management</CardTitle>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}