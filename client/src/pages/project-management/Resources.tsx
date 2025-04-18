import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter,
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserCircle, Users, Briefcase, CalendarClock, Gauge } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { z } from 'zod';

// Type definitions for resources
interface TeamMember {
  id: number;
  initials: string;
  code_name: string | null;
  role: string;
  specialization: string | null;
  user_id: number;
  is_project_manager: boolean;
  is_engineer: boolean;
}

interface Project {
  id: number;
  name: string;
  description: string | null;
  status: string;
  startDate: string;
  endDate: string | null;
}

interface ResourceAssignment {
  id: number;
  team_member_id: number;
  project_id: number;
  role_type: string;
  utilization_percentage: number;
  assigned_at: string;
  start_date: string | null;
  end_date: string | null;
  status: string;
  billable: boolean;
  hourly_rate: number | null;
  approved_by_id: number | null;
  notes: string | null;
  team_member_initials?: string;
  team_member_role?: string;
  team_member_code_name?: string;
  project_name?: string;
}

// Validation schema for resource assignment form
const resourceAssignmentSchema = z.object({
  team_member_id: z.coerce.number().min(1, 'Please select a team member'),
  project_id: z.coerce.number().min(1, 'Please select a project'),
  role_type: z.string().min(1, 'Please select a role type'),
  utilization_percentage: z.coerce.number().min(1).max(100, 'Utilization must be between 1-100%'),
  status: z.string().default('ACTIVE'),
  billable: z.boolean().default(true),
  start_date: z.string().optional().nullable(),
  end_date: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

type ResourceAssignmentFormData = z.infer<typeof resourceAssignmentSchema>;

export default function ResourceManagementPage() {
  const [selectedAssignment, setSelectedAssignment] = useState<ResourceAssignment | null>(null);
  const [isAssignmentDialogOpen, setIsAssignmentDialogOpen] = useState(false);

  // Data fetching for resources
  const { 
    data: projectManagers,
    isLoading: isLoadingPMs
  } = useQuery({
    queryKey: ['/api/project-management/resources/team-members/project-managers'],
    staleTime: 60000,
  });

  const { 
    data: engineers,
    isLoading: isLoadingEngineers
  } = useQuery({
    queryKey: ['/api/project-management/resources/team-members/engineers'],
    staleTime: 60000,
  });

  const {
    data: projects,
    isLoading: isLoadingProjects
  } = useQuery({
    queryKey: ['/api/project-management/projects'],
    staleTime: 60000,
  });

  const {
    data: resourceAssignments,
    isLoading: isLoadingAssignments
  } = useQuery({
    queryKey: ['/api/project-management/resources/assignments'],
    staleTime: 30000,
  });

  // Setup form for resource assignments
  const form = useForm<ResourceAssignmentFormData>({
    resolver: zodResolver(resourceAssignmentSchema),
    defaultValues: {
      team_member_id: 0,
      project_id: 0,
      role_type: '',
      utilization_percentage: 100,
      status: 'ACTIVE',
      billable: true,
      start_date: new Date().toISOString().split('T')[0],
      end_date: null,
      notes: '',
    },
  });

  // Handle resource assignment form submission
  const handleAssignmentSubmit = async (data: ResourceAssignmentFormData) => {
    try {
      await apiRequest('/api/project-management/resources/assignments', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      // Invalidate and refetch resource assignments
      queryClient.invalidateQueries({ queryKey: ['/api/project-management/resources/assignments'] });
      
      toast({
        title: 'Success',
        description: 'Resource assignment created successfully',
      });
      
      setIsAssignmentDialogOpen(false);
      form.reset();
      
    } catch (error) {
      console.error('Error creating resource assignment:', error);
      toast({
        title: 'Error',
        description: 'Failed to create resource assignment',
        variant: 'destructive',
      });
    }
  };

  // Get details about a team member by ID
  const getTeamMemberDetails = (id: number) => {
    const pmArray = Array.isArray(projectManagers) ? projectManagers : [];
    const engArray = Array.isArray(engineers) ? engineers : [];
    const allTeamMembers = [...pmArray, ...engArray];
    const filtered = allTeamMembers.filter(tm => tm.id === id);
    return filtered.length > 0 ? filtered[0] : null;
  };

  // Get project details by ID
  const getProjectDetails = (id: number) => {
    const projectsArray = Array.isArray(projects) ? projects : [];
    const filtered = projectsArray.filter((p: any) => p.id === id);
    return filtered.length > 0 ? filtered[0] : null;
  };

  // Render role badge based on role type
  const renderRoleBadge = (roleType: string) => {
    switch(roleType.toUpperCase()) {
      case 'PROJECT_MANAGER':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Project Manager</Badge>;
      case 'ENGINEER':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Engineer</Badge>;
      case 'LEAD_ENGINEER':
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Lead Engineer</Badge>;
      case 'CONSULTANT':
        return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">Consultant</Badge>;
      default:
        return <Badge variant="outline">{roleType}</Badge>;
    }
  };

  // Status badge for assignments
  const renderStatusBadge = (status: string) => {
    switch(status.toUpperCase()) {
      case 'ACTIVE':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Active</Badge>;
      case 'COMPLETED':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Completed</Badge>;
      case 'ON_HOLD':
        return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">On Hold</Badge>;
      case 'CANCELLED':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Render loading or error states
  if (isLoadingPMs || isLoadingEngineers || isLoadingProjects || isLoadingAssignments) {
    return (
      <Layout>
        <div className="container mx-auto p-4">
          <h1 className="text-2xl font-bold mb-6">Resource Management</h1>
          <div className="space-y-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Resource Management</h1>
        <Dialog open={isAssignmentDialogOpen} onOpenChange={setIsAssignmentDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Users className="mr-2 h-4 w-4" />
              Assign Resource
            </Button>
          </DialogTrigger>
          
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Assign Resource to Project</DialogTitle>
              <DialogDescription>
                Create a new resource assignment for a team member.
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={form.handleSubmit(handleAssignmentSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="team_member_id">Team Member</Label>
                  <Select 
                    onValueChange={(value) => form.setValue('team_member_id', parseInt(value))}
                    defaultValue=""
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Team Member" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.isArray(projectManagers) && projectManagers.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-xs text-muted-foreground">Project Managers</p>
                          {projectManagers.map((pm: TeamMember) => (
                            <SelectItem key={`pm-${pm.id}`} value={pm.id.toString()}>
                              {pm.initials} - {pm.code_name || pm.role}
                            </SelectItem>
                          ))}
                        </div>
                      )}
                      
                      {Array.isArray(engineers) && engineers.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-xs text-muted-foreground">Engineers</p>
                          {engineers.map((eng: TeamMember) => (
                            <SelectItem key={`eng-${eng.id}`} value={eng.id.toString()}>
                              {eng.initials} - {eng.code_name || eng.role}
                            </SelectItem>
                          ))}
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.team_member_id && (
                    <p className="text-sm text-red-500">{form.formState.errors.team_member_id.message}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="project_id">Project</Label>
                  <Select 
                    onValueChange={(value) => form.setValue('project_id', parseInt(value))}
                    defaultValue=""
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Project" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.isArray(projects) && projects.map((project: Project) => (
                        <SelectItem key={project.id} value={project.id.toString()}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.project_id && (
                    <p className="text-sm text-red-500">{form.formState.errors.project_id.message}</p>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="role_type">Role Type</Label>
                  <Select 
                    onValueChange={(value) => form.setValue('role_type', value)}
                    defaultValue=""
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PROJECT_MANAGER">Project Manager</SelectItem>
                      <SelectItem value="LEAD_ENGINEER">Lead Engineer</SelectItem>
                      <SelectItem value="ENGINEER">Engineer</SelectItem>
                      <SelectItem value="CONSULTANT">Consultant</SelectItem>
                      <SelectItem value="ADVISOR">Advisor</SelectItem>
                    </SelectContent>
                  </Select>
                  {form.formState.errors.role_type && (
                    <p className="text-sm text-red-500">{form.formState.errors.role_type.message}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="utilization_percentage">Utilization %</Label>
                  <Input
                    id="utilization_percentage"
                    type="number"
                    min={1}
                    max={100}
                    {...form.register('utilization_percentage', { valueAsNumber: true })}
                  />
                  {form.formState.errors.utilization_percentage && (
                    <p className="text-sm text-red-500">{form.formState.errors.utilization_percentage.message}</p>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date">Start Date</Label>
                  <Input
                    id="start_date"
                    type="date"
                    {...form.register('start_date')}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="end_date">End Date</Label>
                  <Input
                    id="end_date"
                    type="date"
                    {...form.register('end_date')}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  {...form.register('notes')}
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="billable"
                  className="rounded border-gray-300"
                  {...form.register('billable')}
                />
                <Label htmlFor="billable">Billable Assignment</Label>
              </div>
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAssignmentDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Create Assignment
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      <Tabs defaultValue="assignments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="assignments">
            <Briefcase className="mr-2 h-4 w-4" />
            Resource Assignments
          </TabsTrigger>
          <TabsTrigger value="managers">
            <UserCircle className="mr-2 h-4 w-4" />
            Project Managers
          </TabsTrigger>
          <TabsTrigger value="engineers">
            <Gauge className="mr-2 h-4 w-4" />
            Engineers
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="assignments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Current Assignments</CardTitle>
              <CardDescription>
                Overview of resource allocations across all projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              {Array.isArray(resourceAssignments) && resourceAssignments.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Resource</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-center">Utilization</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Dates</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {resourceAssignments.map((assignment: ResourceAssignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell className="font-medium">
                          {assignment.team_member_code_name || assignment.team_member_initials}
                        </TableCell>
                        <TableCell>{assignment.project_name}</TableCell>
                        <TableCell>{renderRoleBadge(assignment.role_type)}</TableCell>
                        <TableCell className="text-center">
                          {assignment.utilization_percentage}%
                        </TableCell>
                        <TableCell>{renderStatusBadge(assignment.status)}</TableCell>
                        <TableCell>
                          <span className="flex items-center">
                            <CalendarClock className="mr-1 h-3 w-3 opacity-70" />
                            {assignment.start_date ? new Date(assignment.start_date).toLocaleDateString() : 'N/A'} 
                            {assignment.end_date ? ` - ${new Date(assignment.end_date).toLocaleDateString()}` : ''}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  No resource assignments found. Click "Assign Resource" to add one.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="managers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Project Managers</CardTitle>
              <CardDescription>
                Team members with project management responsibilities
              </CardDescription>
            </CardHeader>
            <CardContent>
              {Array.isArray(projectManagers) && projectManagers.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {projectManagers.map((pm: TeamMember) => (
                    <Card key={pm.id} className="overflow-hidden">
                      <CardHeader className="bg-blue-50 pb-2">
                        <CardTitle className="flex items-center text-lg">
                          <div className="bg-blue-700 text-white rounded-full h-8 w-8 flex items-center justify-center mr-2">
                            {pm.initials}
                          </div>
                          {pm.code_name || pm.role}
                        </CardTitle>
                        <CardDescription>{pm.role}</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-4">
                        {pm.specialization && (
                          <div className="text-sm mb-2">
                            <span className="font-semibold">Specialization:</span> {pm.specialization}
                          </div>
                        )}
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          Project Manager
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  No team members with Project Manager designation found.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="engineers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Engineers</CardTitle>
              <CardDescription>
                Team members with engineering responsibilities
              </CardDescription>
            </CardHeader>
            <CardContent>
              {Array.isArray(engineers) && engineers.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {engineers.map((eng: TeamMember) => (
                    <Card key={eng.id} className="overflow-hidden">
                      <CardHeader className="bg-green-50 pb-2">
                        <CardTitle className="flex items-center text-lg">
                          <div className="bg-green-700 text-white rounded-full h-8 w-8 flex items-center justify-center mr-2">
                            {eng.initials}
                          </div>
                          {eng.code_name || eng.role}
                        </CardTitle>
                        <CardDescription>{eng.role}</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-4">
                        {eng.specialization && (
                          <div className="text-sm mb-2">
                            <span className="font-semibold">Specialization:</span> {eng.specialization}
                          </div>
                        )}
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                          Engineer
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  No team members with Engineer designation found.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
    </Layout>
  );
}