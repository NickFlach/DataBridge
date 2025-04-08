import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "../../components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Search, Users, Calendar, UserPlus, Filter, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow
} from "@/components/ui/table";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";

/**
 * Resources Management Page
 * 
 * Allows viewing and managing project resources (team members)
 * with their roles (PM/Engineer) and project assignments.
 */
export default function Resources() {
  const [searchTerm, setSearchTerm] = useState("");
  
  // Fetch all team members with their roles and assignments
  const teamQuery = useQuery({
    queryKey: ['/api/project-management/team-members'],
    // The query will use the default fetcher from our setup
  });
  
  // Fetch all projects for assignment options
  const projectsQuery = useQuery({
    queryKey: ['/api/project-management/projects'],
    // The query will use the default fetcher from our setup
  });

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-phosphor">Resource Management</h1>
          <Button className="flex items-center gap-1">
            <UserPlus className="h-4 w-4" />
            Add Resource
          </Button>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                <Input
                  placeholder="Search resources..."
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
                <Calendar className="h-4 w-4" />
                Availability
              </Button>
              <Button variant="outline" className="flex items-center gap-1">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="all" className="mb-8">
          <TabsList>
            <TabsTrigger value="all">All Resources</TabsTrigger>
            <TabsTrigger value="pm">Project Managers</TabsTrigger>
            <TabsTrigger value="engineer">Engineers</TabsTrigger>
            <TabsTrigger value="unassigned">Unassigned</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-4">
            {teamQuery.isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : teamQuery.isError ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center text-destructive">
                    Failed to load resource data. Please try again later.
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <Table>
                  <TableCaption>List of all team members with project management roles</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[200px]">Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Projects Assigned</TableHead>
                      <TableHead>Tasks Assigned</TableHead>
                      <TableHead>Utilization</TableHead>
                      <TableHead>Availability</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* Sample data - will be replaced with actual resource data */}
                    {sampleTeamMembers.filter(member => 
                      member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      member.role.toLowerCase().includes(searchTerm.toLowerCase())
                    ).map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                              {member.name.split(' ').map(n => n[0]).join('')}
                            </div>
                            <div>
                              <div>{member.name}</div>
                              <div className="text-xs text-gray-500">{member.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <RoleBadge role={member.role} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {member.projects.map((project, index) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {project}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>{member.taskCount}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-16 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${getUtilizationColor(member.utilization)}`} 
                                style={{ width: `${member.utilization}%` }}
                              ></div>
                            </div>
                            <span className="text-xs">{member.utilization}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <AvailabilityBadge availability={member.availability} />
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                Actions
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>View Details</DropdownMenuItem>
                              <DropdownMenuItem>Assign to Project</DropdownMenuItem>
                              <DropdownMenuItem>Edit Role</DropdownMenuItem>
                              <DropdownMenuItem>View Calendar</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>
          
          {/* Other tab contents would follow the same pattern */}
          <TabsContent value="pm" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter for Project Managers will appear here
            </div>
          </TabsContent>
          <TabsContent value="engineer" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter for Engineers will appear here
            </div>
          </TabsContent>
          <TabsContent value="unassigned" className="mt-4">
            <div className="text-center p-8 text-gray-500">
              Filter for Unassigned resources will appear here
            </div>
          </TabsContent>
        </Tabs>
        
        {/* Resource allocation overview */}
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4">Resource Allocation Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Project Managers</CardTitle>
                <CardDescription>Resource utilization for PMs</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-48 flex items-center justify-center bg-gray-50 rounded-md">
                  <p className="text-gray-500">PM utilization chart will be displayed here</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Engineers</CardTitle>
                <CardDescription>Resource utilization for Engineers</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-48 flex items-center justify-center bg-gray-50 rounded-md">
                  <p className="text-gray-500">Engineer utilization chart will be displayed here</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Cross-Project Allocation</CardTitle>
                <CardDescription>Resource distribution across projects</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-48 flex items-center justify-center bg-gray-50 rounded-md">
                  <p className="text-gray-500">Cross-project allocation chart will be displayed here</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}

// Role badge component
function RoleBadge({ role }: { role: string }) {
  if (role === 'Project Manager') {
    return <Badge variant="default">Project Manager</Badge>;
  } else if (role === 'Engineer') {
    return <Badge variant="secondary">Engineer</Badge>;
  } else {
    return <Badge variant="outline">{role}</Badge>;
  }
}

// Availability badge component
function AvailabilityBadge({ availability }: { availability: string }) {
  const variant = {
    'Available': 'success',
    'Partial': 'warning',
    'Unavailable': 'destructive'
  }[availability] as 'success' | 'warning' | 'destructive';

  return <Badge variant={variant}>{availability}</Badge>;
}

// Get utilization color based on percentage
function getUtilizationColor(utilization: number) {
  if (utilization < 50) return 'bg-green-500';
  if (utilization < 80) return 'bg-amber-500';
  return 'bg-red-500';
}

// Sample team members data
const sampleTeamMembers = [
  {
    id: 1,
    name: 'Ada Lovelace',
    email: 'ada.l@esco.gov',
    role: 'Project Manager',
    projects: ['Zero-Knowledge Authentication System', 'Field Operation Management Portal'],
    taskCount: 8,
    utilization: 85,
    availability: 'Partial'
  },
  {
    id: 2,
    name: 'Tomás Rodriguez',
    email: 'tomas.r@esco.gov',
    role: 'Engineer',
    projects: ['Zero-Knowledge Authentication System', 'Secure Communication Protocol'],
    taskCount: 12,
    utilization: 95,
    availability: 'Unavailable'
  },
  {
    id: 3,
    name: 'Jamie Wong',
    email: 'jamie.w@esco.gov',
    role: 'Engineer',
    projects: ['Secure Communication Protocol'],
    taskCount: 5,
    utilization: 65,
    availability: 'Partial'
  },
  {
    id: 4,
    name: 'Devon Chen',
    email: 'devon.c@esco.gov',
    role: 'Project Manager',
    projects: ['Agent Training Platform'],
    taskCount: 6,
    utilization: 55,
    availability: 'Available'
  },
  {
    id: 5,
    name: 'Yuki Tanaka',
    email: 'yuki.t@esco.gov',
    role: 'Engineer',
    projects: ['Resource Allocation Optimizer', 'Zero-Knowledge Authentication System'],
    taskCount: 9,
    utilization: 80,
    availability: 'Partial'
  },
  {
    id: 6,
    name: 'Zara Mahmood',
    email: 'zara.m@esco.gov',
    role: 'Project Manager',
    projects: ['Intelligence Analysis Toolkit'],
    taskCount: 7,
    utilization: 70,
    availability: 'Available'
  },
  {
    id: 7,
    name: 'Alex Petrov',
    email: 'alex.p@esco.gov',
    role: 'Engineer',
    projects: ['Cryptography Standards Update', 'Zero-Knowledge Authentication System'],
    taskCount: 10,
    utilization: 90,
    availability: 'Unavailable'
  }
];