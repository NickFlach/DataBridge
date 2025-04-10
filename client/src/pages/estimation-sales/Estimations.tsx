import React, { useState } from "react";
import { Link } from "wouter";
import { Layout } from "../../components/Layout";
import {
  Card,
  CardContent,
  CardDescription,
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
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FileStack,
  Search,
  Plus,
  Filter,
  Download,
  CalendarDays,
  User,
  Building,
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
} from "lucide-react";

/**
 * Estimations - List and manage all estimations
 */
export default function Estimations() {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Sample data for estimations
  const allEstimations = [
    {
      id: 1,
      number: "EST-2025-001",
      client: "Acme Corporation",
      projectName: "Website Redesign",
      value: "$75,000",
      status: "approved",
      date: "Apr 5, 2025",
      estimator: "Sarah Johnson",
      erpStatus: "completed",
    },
    {
      id: 2,
      number: "EST-2025-002",
      client: "TechSolutions Inc.",
      projectName: "Mobile App Development",
      value: "$120,000",
      status: "pending",
      date: "Apr 3, 2025",
      estimator: "Michael Reynolds",
      erpStatus: "not-started",
    },
    {
      id: 3,
      number: "EST-2025-003",
      client: "Global Enterprises",
      projectName: "Network Infrastructure Upgrade",
      value: "$95,000",
      status: "approved",
      date: "Apr 2, 2025",
      estimator: "Sarah Johnson",
      erpStatus: "completed",
    },
    {
      id: 4,
      number: "EST-2025-004",
      client: "Innovate Media Group",
      projectName: "Digital Marketing Campaign",
      value: "$45,000",
      status: "in-progress",
      date: "Mar 29, 2025",
      estimator: "David Chen",
      erpStatus: "in-progress",
    },
    {
      id: 5,
      number: "EST-2025-005",
      client: "EcoCorp",
      projectName: "Solar Panel Installation",
      value: "$210,000",
      status: "completed",
      date: "Mar 25, 2025",
      estimator: "Michael Reynolds",
      erpStatus: "completed",
    },
    {
      id: 6,
      number: "EST-2025-006",
      client: "Financial Services LLC",
      projectName: "Cloud Migration",
      value: "$85,000",
      status: "pending",
      date: "Mar 20, 2025",
      estimator: "Sarah Johnson",
      erpStatus: "not-started",
    },
    {
      id: 7,
      number: "EST-2025-007",
      client: "Healthcare Systems",
      projectName: "Security Audit",
      value: "$35,000",
      status: "pending",
      date: "Mar 18, 2025",
      estimator: "David Chen",
      erpStatus: "not-started",
    },
    {
      id: 8,
      number: "EST-2025-008",
      client: "Educational Institute",
      projectName: "E-Learning Platform Development",
      value: "$150,000",
      status: "declined",
      date: "Mar 15, 2025",
      estimator: "Michael Reynolds",
      erpStatus: "not-started",
    },
    {
      id: 9,
      number: "EST-2025-009",
      client: "Retail Stores Inc.",
      projectName: "Point of Sale System Integration",
      value: "$65,000",
      status: "approved",
      date: "Mar 12, 2025",
      estimator: "Sarah Johnson",
      erpStatus: "in-progress",
    },
    {
      id: 10,
      number: "EST-2025-010",
      client: "Manufacturing Co.",
      projectName: "Industrial IoT Implementation",
      value: "$180,000",
      status: "in-progress",
      date: "Mar 10, 2025",
      estimator: "David Chen",
      erpStatus: "not-started",
    },
    {
      id: 11,
      number: "EST-2025-011",
      client: "Government Agency",
      projectName: "Document Management System",
      value: "$95,000",
      status: "declined",
      date: "Mar 5, 2025",
      estimator: "Michael Reynolds",
      erpStatus: "not-started",
    },
    {
      id: 12,
      number: "EST-2025-012",
      client: "Entertainment Productions",
      projectName: "Studio Equipment Upgrade",
      value: "$125,000",
      status: "completed",
      date: "Mar 1, 2025",
      estimator: "Sarah Johnson",
      erpStatus: "completed",
    },
  ];

  // Filter estimations based on search query and status
  const filteredEstimations = allEstimations.filter((estimation) => {
    // Filter by search query
    const matchesSearch =
      searchQuery === "" ||
      estimation.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      estimation.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
      estimation.projectName.toLowerCase().includes(searchQuery.toLowerCase());

    // Filter by status
    const matchesStatus =
      statusFilter === "all" || estimation.status === statusFilter;

    // Filter by tab
    if (activeTab === "all") {
      return matchesSearch && matchesStatus;
    } else if (activeTab === "recent") {
      // Show only the 5 most recent estimations
      return matchesSearch && matchesStatus && allEstimations.indexOf(estimation) < 5;
    } else if (activeTab === "pending") {
      return matchesSearch && matchesStatus && estimation.status === "pending";
    } else if (activeTab === "approved") {
      return matchesSearch && matchesStatus && estimation.status === "approved";
    } else if (activeTab === "in-progress") {
      return matchesSearch && matchesStatus && estimation.status === "in-progress";
    } else if (activeTab === "completed") {
      return matchesSearch && matchesStatus && estimation.status === "completed";
    } else if (activeTab === "declined") {
      return matchesSearch && matchesStatus && estimation.status === "declined";
    }
    
    return matchesSearch && matchesStatus;
  });

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">
              Estimations
            </h1>
            <p className="text-static-dark mt-1">
              View and manage all project estimations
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

        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-static-dark" />
            <Input
              placeholder="Search by number, client, or project name..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="declined">Declined</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs
          defaultValue="all"
          value={activeTab}
          onValueChange={setActiveTab}
          className="mb-6"
        >
          <TabsList className="grid grid-cols-2 md:grid-cols-7 w-full">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="recent">Recent</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="in-progress">In Progress</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="declined">Declined</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Estimations Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>All Estimations</CardTitle>
            <CardDescription>
              {filteredEstimations.length} estimation{filteredEstimations.length !== 1 ? 's' : ''} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Estimation</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Creator</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>ERP Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEstimations.length > 0 ? (
                  filteredEstimations.map((estimation) => (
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
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
                            <Clock className="h-3 w-3 mr-1" />
                            Pending
                          </Badge>
                        )}
                        {estimation.status === 'approved' && (
                          <Badge variant="outline" className="bg-green-100 text-green-800 hover:bg-green-100">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Approved
                          </Badge>
                        )}
                        {estimation.status === 'in-progress' && (
                          <Badge variant="outline" className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                            <Clock className="h-3 w-3 mr-1" />
                            In Progress
                          </Badge>
                        )}
                        {estimation.status === 'completed' && (
                          <Badge variant="outline" className="bg-purple-100 text-purple-800 hover:bg-purple-100">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Completed
                          </Badge>
                        )}
                        {estimation.status === 'declined' && (
                          <Badge variant="outline" className="bg-red-100 text-red-800 hover:bg-red-100">
                            <XCircle className="h-3 w-3 mr-1" />
                            Declined
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{estimation.estimator}</TableCell>
                      <TableCell>{estimation.date}</TableCell>
                      <TableCell>
                        {estimation.erpStatus === 'not-started' && (
                          <Badge variant="outline" className="text-static-dark">
                            Not Started
                          </Badge>
                        )}
                        {estimation.erpStatus === 'in-progress' && (
                          <Badge variant="outline" className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                            <Clock className="h-3 w-3 mr-1" />
                            Syncing
                          </Badge>
                        )}
                        {estimation.erpStatus === 'completed' && (
                          <Badge variant="outline" className="bg-green-100 text-green-800 hover:bg-green-100">
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Synced
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center justify-center">
                        <FileStack className="h-8 w-8 text-static-dark mb-2" />
                        <p className="text-lg text-static-dark mb-1">No estimations found</p>
                        <p className="text-sm text-static-dark">
                          Try adjusting your search or filter criteria
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}