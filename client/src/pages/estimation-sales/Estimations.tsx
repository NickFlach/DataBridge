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
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FileText, Plus, MoreHorizontal, Download, Eye, Edit, Trash, Search, Filter, RefreshCw } from "lucide-react";

/**
 * Estimations - List and manage all estimations
 */
export default function Estimations() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Sample data for estimations
  const estimations = [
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
    },
    {
      id: 4,
      number: 'EST-2025-004',
      client: 'Retail Chain Inc',
      project: 'POS System Upgrade',
      status: 'completed',
      value: 65000,
      date: '2025-03-15'
    },
    {
      id: 5,
      number: 'EST-2025-005',
      client: 'Healthcare Services',
      project: 'Patient Portal',
      status: 'pending',
      value: 145000,
      date: '2025-04-10'
    },
    {
      id: 6,
      number: 'EST-2025-006',
      client: 'Financial Analytics',
      project: 'Data Visualization Dashboard',
      status: 'approved',
      value: 89000,
      date: '2025-03-28'
    },
    {
      id: 7,
      number: 'EST-2025-007',
      client: 'Manufacturing Co',
      project: 'Inventory Management System',
      status: 'in-progress',
      value: 110000,
      date: '2025-03-22'
    },
    {
      id: 8,
      number: 'EST-2025-008',
      client: 'Education Institute',
      project: 'Learning Management System',
      status: 'pending',
      value: 78500,
      date: '2025-04-08'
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

  // Filter estimations based on search term and status
  const filteredEstimations = estimations.filter(estimation => {
    const matchesSearch = 
      estimation.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      estimation.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
      estimation.project.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || estimation.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">Estimations</h1>
            <div className="flex mt-2 space-x-2 text-sm text-static-dark">
              <Link href="/" className="hover:text-phosphor">Dashboard</Link>
              <span>|</span>
              <Link href="/estimation-sales" className="hover:text-phosphor">Estimation & Sales</Link>
              <span>|</span>
              <Link href="/estimation-sales/estimations" className="text-phosphor">Estimations</Link>
            </div>
          </div>
          <Link href="/estimation-sales/estimations/new">
            <Button className="bg-phosphor hover:bg-phosphor/90">
              <Plus className="mr-2 h-4 w-4" />
              New Estimation
            </Button>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Estimations</CardTitle>
            <CardDescription>
              View and manage client estimations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
              <div className="relative w-full md:w-1/3">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-static-dark" />
                <Input
                  placeholder="Search estimations..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="icon">
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Number</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEstimations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-static-dark">
                        <FileText className="h-10 w-10 mx-auto mb-3 opacity-50" />
                        <p className="text-base">No estimations found</p>
                        <p className="text-sm">Try changing your search criteria or create a new estimation</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEstimations.map((estimation) => (
                      <TableRow key={estimation.id}>
                        <TableCell>
                          <Link href={`/estimation-sales/estimations/${estimation.id}`}>
                            <span className="text-phosphor hover:underline font-medium">
                              {estimation.number}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell>{estimation.project}</TableCell>
                        <TableCell>{estimation.client}</TableCell>
                        <TableCell>{formatDate(estimation.date)}</TableCell>
                        <TableCell>{formatCurrency(estimation.value)}</TableCell>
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
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Open menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem>
                                <Eye className="mr-2 h-4 w-4" />
                                <Link href={`/estimation-sales/estimations/${estimation.id}`}>
                                  View Details
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Edit className="mr-2 h-4 w-4" />
                                <Link href={`/estimation-sales/estimations/${estimation.id}?edit=true`}>
                                  Edit Estimation
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Download className="mr-2 h-4 w-4" />
                                Export PDF
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive">
                                <Trash className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}