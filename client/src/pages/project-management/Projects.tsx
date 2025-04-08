import React, { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "../../components/Layout";
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart4, 
  Calendar, 
  Filter, 
  Loader2, 
  Plus, 
  Search, 
  SlidersHorizontal
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";

/**
 * Projects page - Shows all projects with filtering and sorting
 * 
 * Displays projects in a table format with key information and allows
 * filtering by status, portfolio, and search terms. Provides links to
 * individual project detail pages.
 */
export default function Projects() {
  const [searchTerm, setSearchTerm] = useState("");
  
  // Fetch all projects with their basic information
  const projectsQuery = useQuery({
    queryKey: ['/api/project-management/projects'],
    // The query will use the default fetcher from our setup
  });

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-phosphor">Projects</h1>
          <Button className="flex items-center gap-1">
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        </div>

        {/* Project filters and search */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                <Input
                  placeholder="Search projects..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" className="flex items-center gap-1">
                <Filter className="h-4 w-4" />
                Filter
              </Button>
              <Button variant="outline" className="flex items-center gap-1">
                <SlidersHorizontal className="h-4 w-4" />
                Sort
              </Button>
              <Button variant="outline" className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                Timeline
              </Button>
              <Button variant="outline" className="flex items-center gap-1">
                <BarChart4 className="h-4 w-4" />
                Stats
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Projects table */}
        {projectsQuery.isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : projectsQuery.isError ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-destructive">
                Failed to load project data. Please try again later.
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <Table>
              <TableCaption>List of all projects across all portfolios.</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[250px]">Project Name</TableHead>
                  <TableHead>Portfolio</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Tasks</TableHead>
                  <TableHead>PM</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Sample data - will be replaced with actual project data */}
                {sampleProjects.filter(p => 
                  p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  p.portfolio.toLowerCase().includes(searchTerm.toLowerCase())
                ).map((project) => (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium">
                      <Link href={`/project-management/projects/${project.id}`}>
                        <a className="text-primary hover:underline">{project.name}</a>
                      </Link>
                    </TableCell>
                    <TableCell>{project.portfolio}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={project.progress} className="h-2 w-16" />
                        <span className="text-xs">{project.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell>{project.completedTasks}/{project.totalTasks}</TableCell>
                    <TableCell>{project.projectManager}</TableCell>
                    <TableCell>
                      <StatusBadge status={project.status} />
                    </TableCell>
                    <TableCell>
                      <div className={`text-sm ${isOverdue(project.deadline) ? 'text-destructive' : ''}`}>
                        {formatDate(project.deadline)}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm">
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </Layout>
  );
}

// Utility function to format dates
function formatDate(dateString: string) {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', { 
    month: 'short', 
    day: 'numeric', 
    year: 'numeric' 
  }).format(date);
}

// Utility function to check if a date is in the past
function isOverdue(dateString: string) {
  const deadline = new Date(dateString);
  const today = new Date();
  return deadline < today;
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const variant = {
    'on-track': 'success',
    'delayed': 'warning',
    'at-risk': 'destructive',
    'completed': 'default',
    'on-hold': 'secondary'
  }[status] as 'success' | 'warning' | 'destructive' | 'default' | 'secondary';

  const label = {
    'on-track': 'On Track',
    'delayed': 'Delayed',
    'at-risk': 'At Risk',
    'completed': 'Completed',
    'on-hold': 'On Hold'
  }[status];

  return <Badge variant={variant}>{label}</Badge>;
}

// Sample data for display - will be replaced with real data
const sampleProjects = [
  {
    id: 1,
    name: "Zero-Knowledge Authentication System",
    portfolio: "Security Infrastructure",
    progress: 85,
    completedTasks: 17,
    totalTasks: 20,
    projectManager: "Ada L.",
    status: "on-track",
    deadline: "2025-06-15"
  },
  {
    id: 2,
    name: "Field Operation Management Portal",
    portfolio: "Operations Portfolio",
    progress: 62,
    completedTasks: 8,
    totalTasks: 15,
    projectManager: "Tomás R.",
    status: "delayed",
    deadline: "2025-05-22"
  },
  {
    id: 3,
    name: "Secure Communication Protocol",
    portfolio: "Security Infrastructure",
    progress: 45,
    completedTasks: 9,
    totalTasks: 24,
    projectManager: "Jamie W.",
    status: "at-risk",
    deadline: "2025-04-30"
  },
  {
    id: 4,
    name: "Resource Allocation Optimizer",
    portfolio: "Operations Portfolio",
    progress: 100,
    completedTasks: 12,
    totalTasks: 12,
    projectManager: "Yuki T.",
    status: "completed",
    deadline: "2025-03-10"
  },
  {
    id: 5,
    name: "Agent Training Platform",
    portfolio: "Strategic Initiatives",
    progress: 32,
    completedTasks: 6,
    totalTasks: 18,
    projectManager: "Devon C.",
    status: "on-track",
    deadline: "2025-08-01"
  },
  {
    id: 6,
    name: "Intelligence Analysis Toolkit",
    portfolio: "Client Engagements",
    progress: 78,
    completedTasks: 14,
    totalTasks: 19,
    projectManager: "Zara M.",
    status: "on-track",
    deadline: "2025-05-15"
  },
  {
    id: 7,
    name: "Cryptography Standards Update",
    portfolio: "Infrastructure",
    progress: 10,
    completedTasks: 2,
    totalTasks: 22,
    projectManager: "Alex P.",
    status: "on-hold",
    deadline: "2025-09-30"
  }
];