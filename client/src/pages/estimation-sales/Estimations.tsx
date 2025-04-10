import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Layout } from "../../components/Layout";
import { 
  Table, 
  TableHeader, 
  TableRow, 
  TableHead, 
  TableBody, 
  TableCell 
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Loader2, 
  Search, 
  Plus, 
  MoreHorizontal, 
  FileText, 
  Edit, 
  Copy, 
  Send, 
  Check, 
  X, 
  Download 
} from "lucide-react";

/**
 * Estimations - List and manage all client estimations
 */
export default function Estimations() {
  const [searchTerm, setSearchTerm] = useState('');
  
  // Fetch all estimations
  const estimationsQuery = useQuery({
    queryKey: ['/api/estimation-sales/estimations'],
    // The query will use the default fetcher from our setup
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

        {/* Search and filter section */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-grow">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                <Input 
                  placeholder="Search estimations..." 
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">Status</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>All</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>Draft</DropdownMenuItem>
                    <DropdownMenuItem>In Review</DropdownMenuItem>
                    <DropdownMenuItem>Approved</DropdownMenuItem>
                    <DropdownMenuItem>Sent to Client</DropdownMenuItem>
                    <DropdownMenuItem>Accepted</DropdownMenuItem>
                    <DropdownMenuItem>Declined</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">Date Range</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>All Time</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>Last 7 days</DropdownMenuItem>
                    <DropdownMenuItem>Last 30 days</DropdownMenuItem>
                    <DropdownMenuItem>Last 90 days</DropdownMenuItem>
                    <DropdownMenuItem>This Year</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Estimations table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>All Estimations</CardTitle>
            <CardDescription>
              View, edit, and manage your client estimations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {estimationsQuery.isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : estimationsQuery.isError ? (
              <div className="text-center py-4 text-destructive">
                Error loading estimations. Please try again later.
              </div>
            ) : (
              <div className="relative overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Estimation Number</TableHead>
                      <TableHead>Project Name</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Total Value</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* Sample estimation rows */}
                    <EstimationRow
                      id={1}
                      estimationNumber="EST-2025-001"
                      projectName="Atlas Control Systems"
                      clientName="Global Tech Industries"
                      createdAt="2025-03-15"
                      totalEstimatedCost={145750}
                      status="in_review"
                    />
                    <EstimationRow
                      id={2}
                      estimationNumber="EST-2025-002"
                      projectName="Sentinel Security Platform"
                      clientName="Cygnus Defense Corp"
                      createdAt="2025-03-20"
                      totalEstimatedCost={287300}
                      status="approved"
                    />
                    <EstimationRow
                      id={3}
                      estimationNumber="EST-2025-003"
                      projectName="Nexus ERP Integration"
                      clientName="Meridian Manufacturing"
                      createdAt="2025-03-25"
                      totalEstimatedCost={98500}
                      status="draft"
                    />
                    <EstimationRow
                      id={4}
                      estimationNumber="EST-2025-004"
                      projectName="Quantum Analytics Dashboard"
                      clientName="Helios Data Systems"
                      createdAt="2025-03-28"
                      totalEstimatedCost={165200}
                      status="sent_to_client"
                    />
                    <EstimationRow
                      id={5}
                      estimationNumber="EST-2025-005"
                      projectName="Phoenix Automation Suite"
                      clientName="Vulcan Industries"
                      createdAt="2025-04-01"
                      totalEstimatedCost={325700}
                      status="draft"
                    />
                    <EstimationRow
                      id={6}
                      estimationNumber="EST-2025-006"
                      projectName="Orion Data Center Migration"
                      clientName="Stellar Enterprises"
                      createdAt="2025-04-05"
                      totalEstimatedCost={502300}
                      status="in_review"
                    />
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

interface EstimationRowProps {
  id: number;
  estimationNumber: string;
  projectName: string;
  clientName: string;
  createdAt: string;
  totalEstimatedCost: number;
  status: 'draft' | 'in_review' | 'approved' | 'rejected' | 'sent_to_client' | 'accepted' | 'declined';
}

function EstimationRow({ 
  id, 
  estimationNumber, 
  projectName, 
  clientName, 
  createdAt, 
  totalEstimatedCost, 
  status 
}: EstimationRowProps) {
  // Format the cost with proper currency
  const formattedCost = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(totalEstimatedCost);

  // Format the date
  const formattedDate = new Date(createdAt).toLocaleDateString();

  // Map status to appropriate styles
  const statusConfig = {
    'draft': { variant: 'outline', label: 'Draft' },
    'in_review': { variant: 'default', label: 'In Review' },
    'approved': { variant: 'success', label: 'Approved' },
    'rejected': { variant: 'destructive', label: 'Rejected' },
    'sent_to_client': { variant: 'warning', label: 'Sent to Client' },
    'accepted': { variant: 'success', label: 'Accepted' },
    'declined': { variant: 'destructive', label: 'Declined' }
  }[status] as { variant: 'outline' | 'default' | 'success' | 'destructive' | 'warning', label: string };

  return (
    <TableRow>
      <TableCell>
        <Link href={`/estimation-sales/estimations/${id}`} className="font-medium hover:text-phosphor">
          {estimationNumber}
        </Link>
      </TableCell>
      <TableCell>{projectName}</TableCell>
      <TableCell>{clientName}</TableCell>
      <TableCell>{formattedDate}</TableCell>
      <TableCell>{formattedCost}</TableCell>
      <TableCell>
        <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
      </TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
              <span className="sr-only">Actions</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem>
              <FileText className="mr-2 h-4 w-4" /> View Details
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Edit className="mr-2 h-4 w-4" /> Edit Estimation
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Copy className="mr-2 h-4 w-4" /> Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {status === 'draft' && (
              <DropdownMenuItem>
                <Send className="mr-2 h-4 w-4" /> Submit for Review
              </DropdownMenuItem>
            )}
            {status === 'in_review' && (
              <>
                <DropdownMenuItem>
                  <Check className="mr-2 h-4 w-4" /> Approve
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <X className="mr-2 h-4 w-4" /> Reject
                </DropdownMenuItem>
              </>
            )}
            {status === 'approved' && (
              <DropdownMenuItem>
                <Send className="mr-2 h-4 w-4" /> Send to Client
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <Download className="mr-2 h-4 w-4" /> Export as PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}