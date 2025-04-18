import React, { useState } from "react";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "../../components/Layout";
import { Loader2, Calendar, Clock, Users, ChevronRight, ChevronDown, MoreHorizontal, Plus, FileDown, BarChart4 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/**
 * Project Detail Page - Displays detailed information about a project
 * 
 * Shows project metadata, progress statistics, and provides various
 * views including the WBS (Work Breakdown Structure) table,
 * Gantt chart, and resource assignments.
 */
export default function ProjectDetail() {
  // Get the project ID from the URL
  const [, params] = useRoute<{ id: string }>("/project-management/projects/:id");
  const projectId = params?.id ? parseInt(params.id) : 0;
  
  // Fetch project details
  const projectQuery = useQuery({
    queryKey: ['/api/project-management/projects', projectId],
    // The query will use the default fetcher from our setup
    enabled: !!projectId, // Only run if we have a projectId
  });

  // Fetch WBS items for this project
  const wbsQuery = useQuery({
    queryKey: ['/api/project-management/projects', projectId, 'wbs'],
    enabled: !!projectId, // Only run if we have a projectId
  });

  // State for expanded WBS items
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set([1, 2])); // Default expanded items
  
  // Toggle expanded state for a WBS item
  const toggleExpanded = (itemId: number) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  // Sample data to use until actual API is implemented
  const project = {
    id: projectId,
    name: "Zero-Knowledge Authentication System",
    description: "Implementation of a secure, privacy-preserving authentication system using zero-knowledge proofs for field agent verification without compromising identity.",
    portfolio: "Security Infrastructure",
    progress: 85,
    completedTasks: 17,
    totalTasks: 20,
    status: "on-track",
    startDate: "2025-01-15",
    deadline: "2025-06-15",
    projectManager: "Ada L.",
    budget: 125000,
    spent: 98500,
    teamSize: 6
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {projectQuery.isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : projectQuery.isError ? (
          <div className="text-center text-destructive">
            Failed to load project data. Please try again later.
          </div>
        ) : (
          <>
            {/* Project header */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                  <a href="/project-management/projects" className="hover:underline">Projects</a>
                  <ChevronRight className="h-4 w-4" />
                  <span>{project.portfolio}</span>
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-phosphor">{project.name}</h1>
                <p className="text-gray-500 mt-1 max-w-2xl">{project.description}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex items-center gap-1">
                  <FileDown className="h-4 w-4" />
                  Export
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline"><MoreHorizontal className="h-4 w-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>Edit Project</DropdownMenuItem>
                    <DropdownMenuItem>Manage Team</DropdownMenuItem>
                    <DropdownMenuItem>Sync with ERP</DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">Archive Project</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button className="flex items-center gap-1">
                  <Plus className="h-4 w-4" />
                  Add Task
                </Button>
              </div>
            </div>

            {/* Project stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Progress</p>
                      <div className="flex items-baseline mt-1">
                        <div className="text-3xl font-semibold">{project.progress}%</div>
                      </div>
                    </div>
                    <Badge variant="outline">On Track</Badge>
                  </div>
                  <Progress value={project.progress} className="h-2 mt-4" />
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <Calendar className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">Timeline</p>
                      <div className="mt-1 text-sm">
                        <div>Start: {formatDate(project.startDate)}</div>
                        <div className="font-medium">Due: {formatDate(project.deadline)}</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <Clock className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">Tasks</p>
                      <div className="mt-1">
                        <div className="text-3xl font-semibold">{project.completedTasks}/{project.totalTasks}</div>
                        <div className="text-xs text-gray-500">tasks completed</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <Users className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">Team</p>
                      <div className="mt-1">
                        <div className="text-3xl font-semibold">{project.teamSize}</div>
                        <div className="text-xs text-gray-500">team members</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Project tabs */}
            <Tabs defaultValue="wbs" className="mb-8">
              <TabsList className="mb-4">
                <TabsTrigger value="wbs">WBS</TabsTrigger>
                <TabsTrigger value="gantt">Gantt Chart</TabsTrigger>
                <TabsTrigger value="resources">Resources</TabsTrigger>
                <TabsTrigger value="erp">ERP Data</TabsTrigger>
              </TabsList>
              
              <TabsContent value="wbs">
                <Card>
                  <CardHeader className="pb-0">
                    <div className="flex justify-between items-center">
                      <CardTitle>Work Breakdown Structure</CardTitle>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="flex items-center gap-1">
                          <BarChart4 className="h-4 w-4" />
                          Statistics
                        </Button>
                        <Button variant="outline" size="sm" className="flex items-center gap-1">
                          <FileDown className="h-4 w-4" />
                          Export WBS
                        </Button>
                      </div>
                    </div>
                    <CardDescription>
                      Hierarchical breakdown of all project tasks and deliverables
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {wbsQuery.isLoading ? (
                      <div className="flex justify-center items-center h-64">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : wbsQuery.isError ? (
                      <div className="text-center text-destructive p-4">
                        Failed to load WBS data. Please try again later.
                      </div>
                    ) : (
                      <table className="w-full">
                        <thead>
                          <tr className="border-b text-left">
                            <th className="py-3 px-4 font-medium text-gray-500">ID</th>
                            <th className="py-3 px-4 font-medium text-gray-500">Task Name</th>
                            <th className="py-3 px-4 font-medium text-gray-500">Progress</th>
                            <th className="py-3 px-4 font-medium text-gray-500">Status</th>
                            <th className="py-3 px-4 font-medium text-gray-500">Assignee</th>
                            <th className="py-3 px-4 font-medium text-gray-500">Due Date</th>
                            <th className="py-3 px-4 font-medium text-gray-500 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {/* Sample WBS data - structure demonstrates parent/child relationships */}
                          {renderWbsItems(sampleWbsItems, 0, expandedItems, toggleExpanded)}
                        </tbody>
                      </table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="gantt">
                <Card>
                  <CardHeader>
                    <CardTitle>Gantt Chart</CardTitle>
                    <CardDescription>Visual timeline of project tasks and dependencies</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-center items-center p-12 border rounded-md bg-gray-50">
                      <div className="text-center">
                        <p className="text-gray-500 mb-4">Gantt chart visualization will appear here</p>
                        <p className="text-sm text-gray-400">Timeline view of all WBS items with dependencies</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="resources">
                <Card>
                  <CardHeader>
                    <CardTitle>Resource Assignments</CardTitle>
                    <CardDescription>Team members assigned to project tasks</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-center items-center p-12 border rounded-md bg-gray-50">
                      <div className="text-center">
                        <p className="text-gray-500 mb-4">Resource assignment matrix will appear here</p>
                        <p className="text-sm text-gray-400">Showing PM and Engineer assignments with capacity</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="erp">
                <Card>
                  <CardHeader>
                    <CardTitle>ERP Integration</CardTitle>
                    <CardDescription>Data synchronized from external ERP systems</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-center items-center p-12 border rounded-md bg-gray-50">
                      <div className="text-center">
                        <p className="text-gray-500 mb-4">ERP data synchronization interface will appear here</p>
                        <p className="text-sm text-gray-400">Showing actual hours, planned hours, and variance</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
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

// Utility function to render WBS items recursively
function renderWbsItems(
  items: WbsItem[], 
  parentId: number, 
  expandedItems: Set<number>,
  toggleExpanded: (id: number) => void,
  level = 0
) {
  return items
    .filter(item => item.parentId === parentId)
    .map(item => {
      // Check if this item has children
      const hasChildren = items.some(i => i.parentId === item.id);
      // Determine if this item is expanded
      const isExpanded = expandedItems.has(item.id);
      
      // Calculate padding based on nesting level
      const paddingLeft = level * 20 + 12;
      
      // Return a proper JSX fragment to avoid metadata injection
      return (
        <React.Fragment key={item.id}>
          <tr className={`border-b ${level > 0 ? 'bg-gray-50' : ''}`}>
            <td className="py-3 px-4 text-sm">{item.id}</td>
            <td className="py-3 px-4">
              <div className="flex items-center" style={{ paddingLeft: `${paddingLeft}px` }}>
                {hasChildren && (
                  <button 
                    onClick={() => toggleExpanded(item.id)}
                    className="mr-2 text-gray-500 hover:text-gray-700"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                )}
                <span className={`${hasChildren ? 'font-medium' : ''}`}>{item.name}</span>
              </div>
            </td>
            <td className="py-3 px-4">
              <div className="flex items-center gap-2">
                <Progress value={item.progress} className="h-2 w-16" />
                <span className="text-xs">{item.progress}%</span>
              </div>
            </td>
            <td className="py-3 px-4">
              <StatusBadge status={item.status} />
            </td>
            <td className="py-3 px-4 text-sm">{item.assignee}</td>
            <td className="py-3 px-4 text-sm">{formatDate(item.dueDate)}</td>
            <td className="py-3 px-4 text-right">
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </td>
          </tr>
          
          {/* Render children if expanded */}
          {isExpanded && hasChildren && renderWbsItems(items, item.id, expandedItems, toggleExpanded, level + 1)}
        </React.Fragment>
      );
    });
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
  // Convert our status to proper badge variants accepted by the component
  const getVariant = (status: string) => {
    switch(status) {
      case 'on-track': return 'outline'; // Using outline instead of success
      case 'delayed': return 'outline'; // Using outline instead of warning
      case 'at-risk': return 'destructive';
      case 'completed': return 'default';
      case 'not-started': return 'secondary';
      default: return 'outline';
    }
  };
  
  const variant = getVariant(status);

  const label = {
    'on-track': 'On Track',
    'delayed': 'Delayed',
    'at-risk': 'At Risk',
    'completed': 'Completed',
    'not-started': 'Not Started'
  }[status];

  return <Badge variant={variant}>{label}</Badge>;
}

// Types for WBS items
interface WbsItem {
  id: number;
  name: string;
  parentId: number;
  progress: number;
  status: string;
  assignee: string;
  dueDate: string;
}

// Sample WBS data
const sampleWbsItems: WbsItem[] = [
  {
    id: 1,
    name: "System Design & Planning",
    parentId: 0,
    progress: 100,
    status: "completed",
    assignee: "Ada L.",
    dueDate: "2025-02-01"
  },
  {
    id: 2,
    name: "Implementation",
    parentId: 0,
    progress: 75,
    status: "on-track",
    assignee: "Tomás R.",
    dueDate: "2025-05-15"
  },
  {
    id: 3,
    name: "Testing & Validation",
    parentId: 0,
    progress: 30,
    status: "on-track",
    assignee: "Jamie W.",
    dueDate: "2025-06-01"
  },
  {
    id: 4,
    name: "Deployment",
    parentId: 0,
    progress: 0,
    status: "not-started",
    assignee: "Devon C.",
    dueDate: "2025-06-15"
  },
  // Children of "System Design & Planning"
  {
    id: 5,
    name: "Requirements Analysis",
    parentId: 1,
    progress: 100,
    status: "completed",
    assignee: "Ada L.",
    dueDate: "2025-01-20"
  },
  {
    id: 6,
    name: "Architecture Design",
    parentId: 1,
    progress: 100,
    status: "completed",
    assignee: "Alex P.",
    dueDate: "2025-01-25"
  },
  {
    id: 7,
    name: "Security Protocol Definition",
    parentId: 1,
    progress: 100,
    status: "completed",
    assignee: "Jamie W.",
    dueDate: "2025-02-01"
  },
  // Children of "Implementation"
  {
    id: 8,
    name: "Frontend Development",
    parentId: 2,
    progress: 85,
    status: "on-track",
    assignee: "Devon C.",
    dueDate: "2025-04-15"
  },
  {
    id: 9,
    name: "Backend Development",
    parentId: 2,
    progress: 90,
    status: "on-track",
    assignee: "Tomás R.",
    dueDate: "2025-04-30"
  },
  {
    id: 10,
    name: "ZK Protocol Implementation",
    parentId: 2,
    progress: 60,
    status: "delayed",
    assignee: "Zara M.",
    dueDate: "2025-05-15"
  },
  // Children of "Testing & Validation"
  {
    id: 11,
    name: "Unit Testing",
    parentId: 3,
    progress: 70,
    status: "on-track",
    assignee: "Yuki T.",
    dueDate: "2025-05-15"
  },
  {
    id: 12,
    name: "Integration Testing",
    parentId: 3,
    progress: 25,
    status: "at-risk",
    assignee: "Jamie W.",
    dueDate: "2025-05-25"
  },
  {
    id: 13,
    name: "Security Audit",
    parentId: 3,
    progress: 0,
    status: "not-started",
    assignee: "Alex P.",
    dueDate: "2025-06-01"
  },
  // Children of "Deployment"
  {
    id: 14,
    name: "Staging Environment Setup",
    parentId: 4,
    progress: 10,
    status: "not-started",
    assignee: "Devon C.",
    dueDate: "2025-06-05"
  },
  {
    id: 15,
    name: "Production Deployment",
    parentId: 4,
    progress: 0,
    status: "not-started",
    assignee: "Ada L.",
    dueDate: "2025-06-10"
  },
  {
    id: 16,
    name: "Post-Deployment Verification",
    parentId: 4,
    progress: 0,
    status: "not-started",
    assignee: "Tomás R.",
    dueDate: "2025-06-15"
  },
  // Children of "Frontend Development"
  {
    id: 17,
    name: "Authentication UI",
    parentId: 8,
    progress: 100,
    status: "completed",
    assignee: "Devon C.",
    dueDate: "2025-03-30"
  },
  {
    id: 18,
    name: "Admin Dashboard",
    parentId: 8,
    progress: 70,
    status: "on-track",
    assignee: "Devon C.",
    dueDate: "2025-04-15"
  }
];