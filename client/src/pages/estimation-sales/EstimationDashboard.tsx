import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { Loader2, DollarSign, Calendar, Users, BarChart4 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Layout } from "../../components/Layout";
import { Link } from "wouter";

/**
 * Estimation Dashboard - Main entry point for Estimation & Sales section
 * 
 * Displays an overview of all client estimations, their status,
 * and financial metrics.
 */
export default function EstimationDashboard() {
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
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">Estimation Dashboard</h1>
            <div className="flex mt-2 space-x-2 text-sm text-static-dark">
              <Link href="/" className="hover:text-phosphor">Dashboard</Link>
              <span>|</span>
              <Link href="/estimation-sales" className="text-phosphor">Estimation & Sales</Link>
              <span>|</span>
              <Link href="/estimation-sales/estimations" className="hover:text-phosphor">Estimations</Link>
              <span>|</span>
              <Link href="/estimation-sales/clients" className="hover:text-phosphor">Clients</Link>
              <span>|</span>
              <Link href="/estimation-sales/erp" className="hover:text-phosphor">ERP</Link>
            </div>
          </div>
          <Button className="bg-phosphor hover:bg-phosphor/90">
            Create New Estimate
          </Button>
        </div>

        {/* Summary statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Active Estimates" 
            value="14" 
            icon={<BarChart4 className="h-4 w-4" />} 
            trend="up" 
            trendValue="2"
          />
          <StatCard 
            title="Total Value" 
            value="$1.2M" 
            icon={<DollarSign className="h-4 w-4" />} 
            trend="up" 
            trendValue="18%"
          />
          <StatCard 
            title="Average Timeline" 
            value="42 days" 
            icon={<Calendar className="h-4 w-4" />} 
            trend="down" 
            trendValue="3 days"
          />
          <StatCard 
            title="Client Acceptance" 
            value="76%" 
            icon={<Users className="h-4 w-4" />} 
            trend="up" 
            trendValue="4%"
          />
        </div>

        <Tabs defaultValue="all" className="mb-8">
          <TabsList>
            <TabsTrigger value="all">All Estimates</TabsTrigger>
            <TabsTrigger value="draft">Draft</TabsTrigger>
            <TabsTrigger value="in_review">In Review</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="sent">Sent to Client</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-4">
            {estimationsQuery.isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : estimationsQuery.isError ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center text-destructive">
                    Failed to load estimation data. Please try again later.
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Sample estimation cards */}
                <EstimationCard
                  id={1}
                  projectName="Atlas Control Systems"
                  clientName="Global Tech Industries"
                  estimationNumber="EST-2025-001"
                  status="in_review"
                  totalEstimatedCost={145750}
                  createdAt={new Date("2025-03-15").toISOString()}
                />
                <EstimationCard
                  id={2}
                  projectName="Sentinel Security Platform"
                  clientName="Cygnus Defense Corp"
                  estimationNumber="EST-2025-002"
                  status="approved"
                  totalEstimatedCost={287300}
                  createdAt={new Date("2025-03-20").toISOString()}
                />
                <EstimationCard
                  id={3}
                  projectName="Nexus ERP Integration"
                  clientName="Meridian Manufacturing"
                  estimationNumber="EST-2025-003"
                  status="draft"
                  totalEstimatedCost={98500}
                  createdAt={new Date("2025-03-25").toISOString()}
                />
                <EstimationCard
                  id={4}
                  projectName="Quantum Analytics Dashboard"
                  clientName="Helios Data Systems"
                  estimationNumber="EST-2025-004"
                  status="sent_to_client"
                  totalEstimatedCost={165200}
                  createdAt={new Date("2025-03-28").toISOString()}
                />
                <EstimationCard
                  id={5}
                  projectName="Phoenix Automation Suite"
                  clientName="Vulcan Industries"
                  estimationNumber="EST-2025-005"
                  status="draft"
                  totalEstimatedCost={325700}
                  createdAt={new Date("2025-04-01").toISOString()}
                />
                <EstimationCard
                  id={6}
                  projectName="Orion Data Center Migration"
                  clientName="Stellar Enterprises"
                  estimationNumber="EST-2025-006"
                  status="in_review"
                  totalEstimatedCost={502300}
                  createdAt={new Date("2025-04-05").toISOString()}
                />
              </div>
            )}
          </TabsContent>
          
          {/* Other tab contents would follow the same pattern */}
          <TabsContent value="draft" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter content for draft estimates will appear here
            </div>
          </TabsContent>
          <TabsContent value="in_review" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter content for estimates in review will appear here
            </div>
          </TabsContent>
          <TabsContent value="approved" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter content for approved estimates will appear here
            </div>
          </TabsContent>
          <TabsContent value="sent" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter content for estimates sent to clients will appear here
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: 'up' | 'down' | 'neutral';
  trendValue: string;
}

// Stat Card component for displaying summary statistics
function StatCard({ title, value, icon, trend, trendValue }: StatCardProps) {
  const trendColor = {
    'up': 'text-green-500',
    'down': 'text-red-500',
    'neutral': 'text-blue-500'
  }[trend];
  
  const trendIcon = {
    'up': '↑',
    'down': '↓',
    'neutral': '→'
  }[trend];

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm font-medium text-gray-500">{title}</div>
          <div className="bg-obsidian-dark p-1.5 rounded-md">{icon}</div>
        </div>
        <div className="flex items-baseline mt-1">
          <div className="text-3xl font-semibold">{value}</div>
          <div className={`ml-2 text-sm ${trendColor}`}>
            {trendIcon} {trendValue}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface EstimationCardProps {
  id: number;
  projectName: string;
  clientName: string;
  estimationNumber: string;
  status: 'draft' | 'in_review' | 'approved' | 'rejected' | 'sent_to_client' | 'accepted' | 'declined';
  totalEstimatedCost: number;
  createdAt: string;
}

// Estimation Card component for displaying individual estimations
function EstimationCard({ id, projectName, clientName, estimationNumber, status, totalEstimatedCost, createdAt }: EstimationCardProps) {
  // Map status to appropriate variant
  const statusVariant = {
    'draft': 'outline',
    'in_review': 'default',
    'approved': 'success',
    'rejected': 'destructive',
    'sent_to_client': 'warning',
    'accepted': 'success',
    'declined': 'destructive'
  }[status] as 'outline' | 'default' | 'success' | 'destructive' | 'warning';
  
  const statusLabel = {
    'draft': 'Draft',
    'in_review': 'In Review',
    'approved': 'Approved',
    'rejected': 'Rejected',
    'sent_to_client': 'Sent to Client',
    'accepted': 'Accepted',
    'declined': 'Declined'
  }[status];

  // Format the creation date
  const formattedDate = new Date(createdAt).toLocaleDateString();
  
  // Format the cost with proper currency
  const formattedCost = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(totalEstimatedCost);

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl">{projectName}</CardTitle>
            <CardDescription className="text-static-dark">{clientName}</CardDescription>
          </div>
          <Badge variant={statusVariant}>{statusLabel}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div className="text-xs text-static-dark mb-1">Estimate #</div>
            <div className="text-sm">{estimationNumber}</div>
          </div>
          <div>
            <div className="text-xs text-static-dark mb-1">Created</div>
            <div className="text-sm">{formattedDate}</div>
          </div>
        </div>
        
        <div className="flex justify-between items-center">
          <div>
            <div className="text-xs text-static-dark mb-1">Total Value</div>
            <div className="text-lg font-semibold">{formattedCost}</div>
          </div>
          <Link href={`/estimation-sales/estimations/${id}`}>
            <Button variant="outline" size="sm">
              View Details
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}