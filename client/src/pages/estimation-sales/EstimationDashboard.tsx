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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  FileStack,
  PieChart,
  DollarSign,
  CreditCard,
  BuildingIcon,
  UserCheck,
  BarChart,
  CalendarDays,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ExternalLink,
  ChevronRight,
  Plus,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from "recharts";

/**
 * EstimationDashboard - Main dashboard for the Estimation & Sales section
 */
export default function EstimationDashboard() {
  // Sample data for estimation statistics
  const stats = [
    {
      id: 1,
      title: "Total Estimations",
      value: "24",
      change: "+4",
      changeType: "increase", // 'increase' or 'decrease'
      period: "from last month",
      icon: <FileStack className="h-8 w-8 text-blue-400" />,
    },
    {
      id: 2,
      title: "Total Value",
      value: "$845,000",
      change: "+$112,500",
      changeType: "increase",
      period: "from last month",
      icon: <DollarSign className="h-8 w-8 text-emerald-400" />,
    },
    {
      id: 3,
      title: "Approval Rate",
      value: "68%",
      change: "+5%",
      changeType: "increase", 
      period: "from last month",
      icon: <UserCheck className="h-8 w-8 text-indigo-400" />,
    },
    {
      id: 4,
      title: "Avg. Estimation Value",
      value: "$35,200",
      change: "-$2,300",
      changeType: "decrease",
      period: "from last month",
      icon: <BarChart className="h-8 w-8 text-amber-400" />,
    },
  ];

  // Sample data for recent estimations
  const recentEstimations = [
    {
      id: 1,
      number: "EST-2025-001",
      client: "Acme Corporation",
      projectName: "Website Redesign",
      value: "$75,000",
      status: "approved",
      date: "Apr 5, 2025",
    },
    {
      id: 2,
      number: "EST-2025-002",
      client: "TechSolutions Inc.",
      projectName: "Mobile App Development",
      value: "$120,000",
      status: "pending",
      date: "Apr 3, 2025",
    },
    {
      id: 3,
      number: "EST-2025-003",
      client: "Global Enterprises",
      projectName: "Network Infrastructure Upgrade",
      value: "$95,000",
      status: "approved",
      date: "Apr 2, 2025",
    },
    {
      id: 4,
      number: "EST-2025-004",
      client: "Innovate Media Group",
      projectName: "Digital Marketing Campaign",
      value: "$45,000",
      status: "in-progress",
      date: "Mar 29, 2025",
    },
    {
      id: 5,
      number: "EST-2025-005",
      client: "EcoCorp",
      projectName: "Solar Panel Installation",
      value: "$210,000",
      status: "completed",
      date: "Mar 25, 2025",
    },
  ];

  // Sample data for upcoming approvals
  const upcomingApprovals = [
    {
      id: 1,
      number: "EST-2025-002",
      projectName: "Mobile App Development",
      client: "TechSolutions Inc.",
      value: "$120,000",
      approver: "Michael Reynolds",
      dueDate: "Apr 12, 2025",
    },
    {
      id: 2,
      number: "EST-2025-006",
      projectName: "Cloud Migration",
      client: "Financial Services LLC",
      value: "$85,000",
      approver: "Sarah Johnson",
      dueDate: "Apr 15, 2025",
    },
    {
      id: 3,
      number: "EST-2025-007",
      projectName: "Security Audit",
      client: "Healthcare Systems",
      value: "$35,000",
      approver: "David Chen",
      dueDate: "Apr 18, 2025",
    },
  ];

  // Sample data for estimation by status chart
  const estimationsByStatus = [
    { name: "Pending", value: 5, color: "#F59E0B" },
    { name: "Approved", value: 8, color: "#10B981" },
    { name: "In Progress", value: 6, color: "#3B82F6" },
    { name: "Completed", value: 3, color: "#8B5CF6" },
    { name: "Declined", value: 2, color: "#EF4444" },
  ];

  // Sample data for monthly estimation value
  const monthlyEstimationValue = [
    { name: "Nov", value: 410000 },
    { name: "Dec", value: 520000 },
    { name: "Jan", value: 570000 },
    { name: "Feb", value: 620000 },
    { name: "Mar", value: 732500 },
    { name: "Apr", value: 845000 },
  ];

  // Sample data for top clients
  const topClients = [
    { name: "Acme Corporation", value: 280000 },
    { name: "TechSolutions Inc.", value: 210000 },
    { name: "Global Enterprises", value: 176000 },
    { name: "Healthcare Systems", value: 95000 },
    { name: "Financial Services LLC", value: 85000 },
  ];

  // Format currency values
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Generate random color for charts
  const getRandomColor = () => {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  };

  // Create custom chart tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-obsidian-dark border border-obsidian-light p-2 text-xs">
          <p className="text-static-dark">{`${label}`}</p>
          <p className="text-phosphor font-bold">{formatCurrency(payload[0].value)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">
              Estimation & Sales Dashboard
            </h1>
            <p className="text-static-dark mt-1">
              Overview of estimation metrics, recent activities, and sales performance
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/estimation-sales/estimations/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Estimation
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {stats.map((stat) => (
            <Card key={stat.id}>
              <CardContent className="pt-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-static-dark text-sm mb-1">{stat.title}</p>
                    <p className="text-2xl font-bold text-static">{stat.value}</p>
                    <div className="flex items-center mt-1">
                      {stat.changeType === "increase" ? (
                        <TrendingUp className="h-3 w-3 text-emerald-500 mr-1" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
                      )}
                      <span
                        className={
                          stat.changeType === "increase"
                            ? "text-xs text-emerald-500"
                            : "text-xs text-red-500"
                        }
                      >
                        {stat.change} {stat.period}
                      </span>
                    </div>
                  </div>
                  <div className="bg-obsidian-light bg-opacity-20 rounded-lg p-3">
                    {stat.icon}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Recent Estimations - 2 columns */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Recent Estimations</CardTitle>
                  <CardDescription>Latest estimations and their status</CardDescription>
                </div>
                <Link href="/estimation-sales/estimations">
                  <Button variant="ghost" size="sm" className="text-sm">
                    View All
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Estimation</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentEstimations.map((estimation) => (
                    <TableRow key={estimation.id}>
                      <TableCell className="font-medium">
                        <Link
                          href={`/estimation-sales/estimations/${estimation.id}`}
                          className="hover:text-phosphor"
                        >
                          {estimation.number}
                        </Link>
                        <div className="text-xs text-static-dark truncate max-w-[120px]">
                          {estimation.projectName}
                        </div>
                      </TableCell>
                      <TableCell>{estimation.client}</TableCell>
                      <TableCell className="font-medium">{estimation.value}</TableCell>
                      <TableCell>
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
                      </TableCell>
                      <TableCell className="text-right">{estimation.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Estimations by Status - 1 column */}
          <Card>
            <CardHeader>
              <CardTitle>Estimations by Status</CardTitle>
              <CardDescription>Distribution across all statuses</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <div className="w-full h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={estimationsByStatus}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {estimationsByStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
            <CardFooter className="flex justify-center flex-wrap gap-2 pt-0">
              {estimationsByStatus.map((status) => (
                <div key={status.name} className="flex items-center mx-2">
                  <div
                    className="w-3 h-3 rounded-full mr-1"
                    style={{ backgroundColor: status.color }}
                  ></div>
                  <span className="text-xs text-static-dark">
                    {status.name} ({status.value})
                  </span>
                </div>
              ))}
            </CardFooter>
          </Card>
        </div>

        {/* Charts and Approval Rows */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Monthly Estimation Value Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Monthly Estimation Value</CardTitle>
              <CardDescription>Total estimation value over the past 6 months</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={monthlyEstimationValue}
                    margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="name" stroke="#9CA3AF" />
                    <YAxis
                      stroke="#9CA3AF"
                      tickFormatter={(value) => `$${value / 1000}k`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#10B981"
                      strokeWidth={2}
                      dot={{ fill: "#10B981", strokeWidth: 2, r: 4 }}
                      activeDot={{ fill: "#10B981", strokeWidth: 0, r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Upcoming Approvals */}
          <Card>
            <CardHeader>
              <CardTitle>Pending Approvals</CardTitle>
              <CardDescription>Estimations waiting for approval</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {upcomingApprovals.map((approval) => (
                  <div
                    key={approval.id}
                    className="flex flex-col space-y-2 p-3 border border-obsidian-light rounded-lg"
                  >
                    <div className="flex justify-between">
                      <Link
                        href={`/estimation-sales/estimations/${approval.id}`}
                        className="font-medium text-phosphor hover:underline"
                      >
                        {approval.number}
                      </Link>
                      <Badge variant="outline" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
                        Pending
                      </Badge>
                    </div>
                    <p className="text-sm font-medium truncate">
                      {approval.projectName}
                    </p>
                    <div className="flex justify-between text-xs text-static-dark">
                      <span>{approval.client}</span>
                      <span className="font-medium">{approval.value}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-static-dark">Approver:</span>
                      <span>{approval.approver}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-static-dark">Due:</span>
                      <span>{approval.dueDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full">
                <ExternalLink className="mr-2 h-4 w-4" />
                Send Approval Reminders
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Top Clients */}
        <Card>
          <CardHeader>
            <CardTitle>Top Clients by Estimation Value</CardTitle>
            <CardDescription>Clients with highest total estimation values</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsBarChart
                  data={topClients}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 30, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis
                    type="number"
                    stroke="#9CA3AF"
                    tickFormatter={(value) => `$${value / 1000}k`}
                  />
                  <YAxis type="category" dataKey="name" stroke="#9CA3AF" width={150} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                </RechartsBarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}