import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Layout } from "../../components/Layout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

/**
 * Portfolio Dashboard - Main entry point for Project Management section
 * 
 * Displays an overview of all portfolios and their projects with status summaries
 * and aggregate metrics. Allows filtering, grouping, and drilling into project details.
 */
export default function PortfolioDashboard() {
  // Fetch all portfolios with their projects
  const portfolioQuery = useQuery({
    queryKey: ['/api/project-management/portfolios'],
    // The query will use the default fetcher from our setup
  });

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-phosphor">Portfolio Dashboard</h1>
            <div className="flex mt-2 space-x-2 text-sm text-static-dark">
              <Link href="/" className="hover:text-phosphor">Dashboard</Link>
              <span>|</span>
              <Link href="/project-management" className="text-phosphor">Project Management</Link>
              <span>|</span>
              <Link href="/project-management/projects" className="hover:text-phosphor">Projects</Link>
              <span>|</span>
              <Link href="/project-management/resources" className="hover:text-phosphor">Resources</Link>
              <span>|</span>
              <Link href="/project-management/erp" className="hover:text-phosphor">ERP</Link>
            </div>
          </div>
          <div className="text-sm text-gray-500">Last updated: {new Date().toLocaleString()}</div>
        </div>

        <Tabs defaultValue="all" className="mb-8">
          <TabsList>
            <TabsTrigger value="all">All Portfolios</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="delayed">Delayed</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-4">
            {portfolioQuery.isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : portfolioQuery.isError ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center text-destructive">
                    Failed to load portfolio data. Please try again later.
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Portfolio cards will go here when we have real data */}
                <PortfolioCard 
                  id={1}
                  name="Operations Portfolio" 
                  description="Operational projects for Q2 2025" 
                  projectCount={5} 
                  completion={78} 
                  status="on-track"
                />
                <PortfolioCard 
                  id={2}
                  name="Strategic Initiatives" 
                  description="Long-term strategic programs and R&D" 
                  projectCount={3} 
                  completion={42} 
                  status="delayed"
                />
                <PortfolioCard 
                  id={3}
                  name="Infrastructure" 
                  description="Technical infrastructure projects" 
                  projectCount={7} 
                  completion={91} 
                  status="on-track"
                />
                <PortfolioCard 
                  id={4}
                  name="Client Engagements" 
                  description="Client-facing mission projects" 
                  projectCount={12} 
                  completion={65} 
                  status="at-risk"
                />
              </div>
            )}
          </TabsContent>
          
          {/* Other tab contents would follow the same pattern */}
          <TabsContent value="active" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter content for active portfolios will appear here
            </div>
          </TabsContent>
          <TabsContent value="delayed" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter content for delayed portfolios will appear here
            </div>
          </TabsContent>
          <TabsContent value="completed" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter content for completed portfolios will appear here
            </div>
          </TabsContent>
        </Tabs>
        
        {/* Summary statistics would go here */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <StatCard title="Total Projects" value="27" trend="up" />
          <StatCard title="On-Track" value="19" trend="up" />
          <StatCard title="Delayed" value="5" trend="down" />
          <StatCard title="At Risk" value="3" trend="neutral" />
        </div>
      </div>
    </Layout>
  );
}

interface PortfolioCardProps {
  id: number;
  name: string;
  description: string;
  projectCount: number;
  completion: number;
  status: 'on-track' | 'delayed' | 'at-risk' | 'completed';
}

// Portfolio Card component for displaying individual portfolios
function PortfolioCard({ id, name, description, projectCount, completion, status }: PortfolioCardProps) {
  // Map status to appropriate color
  const statusColor = {
    'on-track': 'bg-green-500',
    'delayed': 'bg-amber-500',
    'at-risk': 'bg-red-500',
    'completed': 'bg-blue-500'
  }[status];
  
  const statusLabel = {
    'on-track': 'On Track',
    'delayed': 'Delayed',
    'at-risk': 'At Risk',
    'completed': 'Completed'
  }[status];
  
  const statusVariant = {
    'on-track': 'success',
    'delayed': 'warning',
    'at-risk': 'destructive',
    'completed': 'default'
  }[status] as 'success' | 'warning' | 'destructive' | 'default';

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl">{name}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Badge variant={statusVariant}>{statusLabel}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-1">
            <span>Completion</span>
            <span className="font-medium">{completion}%</span>
          </div>
          <Progress value={completion} className="h-2" />
        </div>
        <div className="flex justify-between text-sm text-gray-500">
          <span>{projectCount} Projects</span>
          <a href={`/project-management/portfolios/${id}`} className="text-primary hover:underline">
            View Details →
          </a>
        </div>
      </CardContent>
    </Card>
  );
}

interface StatCardProps {
  title: string;
  value: string;
  trend: 'up' | 'down' | 'neutral';
}

// Stat Card component for displaying summary statistics
function StatCard({ title, value, trend }: StatCardProps) {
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
        <div className="text-sm font-medium text-gray-500">{title}</div>
        <div className="flex items-baseline mt-1">
          <div className="text-3xl font-semibold">{value}</div>
          <div className={`ml-2 text-sm ${trendColor}`}>
            {trendIcon} {trend === 'up' ? '+' : ''}{trend === 'down' ? '-' : ''}2
          </div>
        </div>
      </CardContent>
    </Card>
  );
}