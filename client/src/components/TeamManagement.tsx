import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import { TeamMember } from '@shared/schema';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { AlertCircle, UserPlus, Edit, Trash, Check, X } from 'lucide-react';
import { Label } from '@/components/ui/label';

// Form schema for adding a new team member
const teamMemberSchema = z.object({
  username: z.string().min(3, { message: "Username must be at least 3 characters" }),
  accessCode: z.string().min(4, { message: "Access code must be at least 4 characters" }),
  role: z.string().min(1, { message: "Role is required" }),
  initials: z.string().min(1, { message: "Initials are required" }).max(3, { message: "Initials cannot exceed 3 characters" }),
  color: z.string().min(1, { message: "Color is required" }),
  status: z.string().optional(),
  // New agent-specific fields
  codeName: z.string().optional(),
  clearanceLevel: z.string().optional(),
  specialization: z.string().optional(),
  fieldExperience: z.number().optional(),
  activeDeployment: z.boolean().optional()
});

type TeamMemberFormValues = z.infer<typeof teamMemberSchema>;

const TeamManagement = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  
  // Check if current user is an admin
  const isAdmin = user?.role === "Administrator";

  // Query to fetch all team members
  const { data: teamMembers = [], isLoading, error } = useQuery<TeamMember[]>({
    queryKey: ['/api/team'],
    enabled: !!user,
  });

  // Mutation for adding a new team member
  const addMutation = useMutation({
    mutationFn: (data: TeamMemberFormValues) => 
      apiRequest('POST', '/api/team', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/team'] });
      setIsAddDialogOpen(false);
      toast({
        title: "Team member added",
        description: "New team member has been added successfully",
        variant: "default",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to add team member",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    }
  });

  // Mutation for updating a team member
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number, data: Partial<TeamMemberFormValues> }) => 
      apiRequest('PATCH', `/api/team/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/team'] });
      setIsEditDialogOpen(false);
      toast({
        title: "Team member updated",
        description: "Team member has been updated successfully",
        variant: "default",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update team member",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    }
  });

  // Mutation for deleting a team member
  const deleteMutation = useMutation({
    mutationFn: (id: number) => 
      apiRequest('DELETE', `/api/team/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/team'] });
      setIsDeleteConfirmOpen(false);
      setSelectedMember(null);
      toast({
        title: "Team member removed",
        description: "Team member has been removed successfully",
        variant: "default",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to remove team member",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    }
  });

  // Form for adding a new team member
  const addForm = useForm<TeamMemberFormValues>({
    resolver: zodResolver(teamMemberSchema),
    defaultValues: {
      username: '',
      accessCode: '',
      role: '',
      initials: '',
      color: 'phosphor',
      status: 'offline',
      // Agent-specific fields
      codeName: '',
      clearanceLevel: 'LEVEL_1',
      specialization: '',
      fieldExperience: 0,
      activeDeployment: false
    },
  });

  // Form for editing a team member
  const editForm = useForm<TeamMemberFormValues>({
    resolver: zodResolver(teamMemberSchema.partial()),
    defaultValues: {
      username: '',
      accessCode: '',
      role: '',
      initials: '',
      color: '',
      status: ''
    },
  });

  // Handler for adding a new team member
  const handleAddSubmit = (data: TeamMemberFormValues) => {
    addMutation.mutate(data);
  };

  // Handler for editing a team member
  const handleEditSubmit = (data: Partial<TeamMemberFormValues>) => {
    if (selectedMember) {
      updateMutation.mutate({ id: selectedMember.id, data });
    }
  };

  // Handler for deleting a team member
  const handleDelete = () => {
    if (selectedMember) {
      deleteMutation.mutate(selectedMember.id);
    }
  };

  // Reset the add form when dialog opens
  useEffect(() => {
    if (isAddDialogOpen) {
      addForm.reset({
        username: '',
        accessCode: '',
        role: '',
        initials: '',
        color: 'phosphor',
        status: 'offline',
        // Agent-specific fields
        codeName: '',
        clearanceLevel: 'LEVEL_1',
        specialization: '',
        fieldExperience: 0,
        activeDeployment: false
      });
    }
  }, [isAddDialogOpen, addForm]);

  // Reset the edit form when dialog opens or selected member changes
  useEffect(() => {
    if (isEditDialogOpen && selectedMember) {
      const teamMember = teamMembers.find((m: TeamMember) => m.id === selectedMember.id);
      if (teamMember) {
        // We don't have direct access to username and accessCode in the TeamMember type
        // So we're just setting the fields we have access to
        editForm.reset({
          role: teamMember.role,
          initials: teamMember.initials,
          color: teamMember.color,
          status: teamMember.status,
          // Agent-specific fields
          codeName: teamMember.codeName || '',
          clearanceLevel: teamMember.clearanceLevel || 'LEVEL_1',
          specialization: teamMember.specialization || '',
          fieldExperience: teamMember.fieldExperience || 0,
          activeDeployment: teamMember.activeDeployment || false
        });
      }
    }
  }, [isEditDialogOpen, selectedMember, teamMembers, editForm]);

  if (!isAdmin) {
    return (
      <Card className="w-full bg-obsidian-light/20 border-phosphor/20">
        <CardHeader>
          <CardTitle className="text-phosphor flex items-center">
            <AlertCircle className="h-5 w-5 mr-2" /> Access Restricted
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-static-dark">Administrator access required to manage team members.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-alien text-phosphor">Team Management</h2>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-phosphor/10 text-phosphor hover:bg-phosphor/20 border border-phosphor">
              <UserPlus className="h-4 w-4 mr-2" /> Add Member
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-obsidian border-phosphor">
            <DialogHeader>
              <DialogTitle className="text-phosphor">Add New Team Member</DialogTitle>
              <DialogDescription className="text-static-dark">
                Create a new user with appropriate access level.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...addForm}>
              <form onSubmit={addForm.handleSubmit(handleAddSubmit)} className="space-y-4">
                <FormField
                  control={addForm.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Username</FormLabel>
                      <FormControl>
                        <Input 
                          className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                          placeholder="Enter username" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="accessCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Access Code</FormLabel>
                      <FormControl>
                        <Input 
                          className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                          placeholder="Enter access code" 
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription className="text-amber/70">
                        Minimum 4 characters, will be used for login
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Role</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-obsidian border-phosphor">
                          <SelectItem value="Administrator" className="text-phosphor">Administrator</SelectItem>
                          <SelectItem value="Analyst" className="text-amber">Analyst</SelectItem>
                          <SelectItem value="Operator" className="text-static">Operator</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={addForm.control}
                    name="initials"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Initials</FormLabel>
                        <FormControl>
                          <Input 
                            className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                            placeholder="2-3 letters" 
                            maxLength={3}
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={addForm.control}
                    name="color"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Color</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                              <SelectValue placeholder="Select color" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="bg-obsidian border-phosphor">
                            <SelectItem value="phosphor" className="text-phosphor">Phosphor</SelectItem>
                            <SelectItem value="amber" className="text-amber">Amber</SelectItem>
                            <SelectItem value="static-dark" className="text-static">Static</SelectItem>
                            <SelectItem value="danger" className="text-danger">Danger</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="border-t border-phosphor/20 pt-4 mt-4">
                  <h4 className="text-amber mb-3 text-sm font-semibold">Agent Information</h4>
                  
                  <FormField
                    control={addForm.control}
                    name="codeName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Code Name</FormLabel>
                        <FormControl>
                          <Input 
                            className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                            placeholder="Agent code name" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <FormField
                      control={addForm.control}
                      name="clearanceLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-static">Clearance Level</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value || "LEVEL_1"}>
                            <FormControl>
                              <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                                <SelectValue placeholder="Select level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="bg-obsidian border-phosphor">
                              <SelectItem value="LEVEL_1" className="text-static">Level 1</SelectItem>
                              <SelectItem value="LEVEL_2" className="text-static">Level 2</SelectItem>
                              <SelectItem value="LEVEL_3" className="text-amber">Level 3</SelectItem>
                              <SelectItem value="LEVEL_4" className="text-amber">Level 4</SelectItem>
                              <SelectItem value="LEVEL_5" className="text-phosphor">Level 5</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={addForm.control}
                      name="fieldExperience"
                      render={({ field: { onChange, value, ...rest } }) => (
                        <FormItem>
                          <FormLabel className="text-static">Field Experience (Years)</FormLabel>
                          <FormControl>
                            <Input 
                              className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                              type="number" 
                              min="0"
                              placeholder="0" 
                              value={value || 0}
                              onChange={(e) => onChange(parseInt(e.target.value) || 0)}
                              {...rest}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="mt-3 grid gap-4">
                    <FormField
                      control={addForm.control}
                      name="specialization"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-static">Specialization</FormLabel>
                          <FormControl>
                            <Input 
                              className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                              placeholder="Agent specialization" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={addForm.control}
                      name="activeDeployment"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-phosphor/30 p-3 bg-obsidian-light/40">
                          <div className="space-y-0.5">
                            <FormLabel className="text-static">Active Deployment</FormLabel>
                            <FormDescription className="text-amber/70">
                              Agent is currently on field assignment
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="data-[state=checked]:bg-phosphor"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
                
                <DialogFooter className="mt-6">
                  <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}
                    className="border-phosphor/50 text-phosphor">
                    Cancel
                  </Button>
                  <Button type="submit" 
                    className="bg-phosphor/10 text-phosphor hover:bg-phosphor/20 border border-phosphor"
                    disabled={addMutation.isPending}>
                    {addMutation.isPending ? 'Adding...' : 'Add Member'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
      
      <Card className="w-full bg-obsidian-light/20 border-phosphor/20">
        <CardHeader>
          <CardTitle className="text-phosphor">Team Roster</CardTitle>
          <CardDescription className="text-static-dark">
            Manage access codes, roles, and assignments for team members.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-pulse text-phosphor">Loading team members...</div>
            </div>
          ) : error ? (
            <div className="flex justify-center items-center h-32 text-danger">
              <AlertCircle className="h-5 w-5 mr-2" /> Error loading team members
            </div>
          ) : (
            <Table>
              <TableCaption>Current team members in system.</TableCaption>
              <TableHeader>
                <TableRow className="border-b border-phosphor/20">
                  <TableHead className="text-static">User ID</TableHead>
                  <TableHead className="text-static">Initials</TableHead>
                  <TableHead className="text-static">Role</TableHead>
                  <TableHead className="text-static">Status</TableHead>
                  <TableHead className="text-static">Agent Info</TableHead>
                  <TableHead className="text-static text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamMembers.map((member: TeamMember) => (
                  <TableRow key={member.id} className="border-b border-phosphor/10">
                    <TableCell className="font-mono text-phosphor">{member.userId}</TableCell>
                    <TableCell>
                      <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full bg-${member.color}/20 text-${member.color}`}>
                        {member.initials}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`bg-${member.color}/10 text-${member.color} border border-${member.color}/30`}>
                        {member.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <div className={`h-2 w-2 rounded-full mr-2 ${
                          member.status === 'active' ? 'bg-phosphor animate-pulse' :
                          member.status === 'focused' ? 'bg-amber' : 'bg-static-dark'
                        }`}></div>
                        <span className={`capitalize ${
                          member.status === 'active' ? 'text-phosphor' :
                          member.status === 'focused' ? 'text-amber' : 'text-static-dark'
                        }`}>
                          {member.status}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        {member.codeName && (
                          <div className="text-xs">
                            <span className="text-static-dark">CODE:</span> 
                            <span className="ml-1 text-amber font-mono">{member.codeName}</span>
                          </div>
                        )}
                        {member.clearanceLevel && (
                          <div className="text-xs">
                            <span className="text-static-dark">CLEARANCE:</span>
                            <Badge className="ml-1 text-[10px] px-1 bg-phosphor/5 border border-phosphor/20 text-phosphor">
                              {member.clearanceLevel}
                            </Badge>
                          </div>
                        )}
                        {member.activeDeployment && (
                          <Badge className="text-[10px] px-1 w-fit mt-1 bg-danger/5 border border-danger/20 text-danger">
                            DEPLOYED
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedMember(member);
                          setIsEditDialogOpen(true);
                        }}
                        className="h-8 w-8 text-static hover:text-phosphor hover:bg-phosphor/10"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedMember(member);
                          setIsDeleteConfirmOpen(true);
                        }}
                        className="h-8 w-8 text-static hover:text-danger hover:bg-danger/10"
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      
      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-obsidian border-phosphor">
          <DialogHeader>
            <DialogTitle className="text-phosphor">Edit Team Member</DialogTitle>
            <DialogDescription className="text-static-dark">
              Update team member details and access level.
            </DialogDescription>
          </DialogHeader>
          
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-static">Role</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-obsidian border-phosphor">
                        <SelectItem value="Administrator" className="text-phosphor">Administrator</SelectItem>
                        <SelectItem value="Analyst" className="text-amber">Analyst</SelectItem>
                        <SelectItem value="Operator" className="text-static">Operator</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={editForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-static">Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-obsidian border-phosphor">
                        <SelectItem value="active" className="text-phosphor">Active</SelectItem>
                        <SelectItem value="focused" className="text-amber">Focused</SelectItem>
                        <SelectItem value="offline" className="text-static">Offline</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="initials"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Initials</FormLabel>
                      <FormControl>
                        <Input 
                          className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                          placeholder="2-3 letters" 
                          maxLength={3}
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Color</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                            <SelectValue placeholder="Select color" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-obsidian border-phosphor">
                          <SelectItem value="phosphor" className="text-phosphor">Phosphor</SelectItem>
                          <SelectItem value="amber" className="text-amber">Amber</SelectItem>
                          <SelectItem value="static-dark" className="text-static">Static</SelectItem>
                          <SelectItem value="danger" className="text-danger">Danger</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="border-t border-phosphor/20 pt-4 mt-4">
                <h4 className="text-amber mb-3 text-sm font-semibold">Agent Information</h4>
                
                <FormField
                  control={editForm.control}
                  name="codeName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Code Name</FormLabel>
                      <FormControl>
                        <Input 
                          className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                          placeholder="Agent code name" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <FormField
                    control={editForm.control}
                    name="clearanceLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Clearance Level</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value || "LEVEL_1"}>
                          <FormControl>
                            <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                              <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="bg-obsidian border-phosphor">
                            <SelectItem value="LEVEL_1" className="text-static">Level 1</SelectItem>
                            <SelectItem value="LEVEL_2" className="text-static">Level 2</SelectItem>
                            <SelectItem value="LEVEL_3" className="text-amber">Level 3</SelectItem>
                            <SelectItem value="LEVEL_4" className="text-amber">Level 4</SelectItem>
                            <SelectItem value="LEVEL_5" className="text-phosphor">Level 5</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={editForm.control}
                    name="fieldExperience"
                    render={({ field: { onChange, value, ...rest } }) => (
                      <FormItem>
                        <FormLabel className="text-static">Field Experience (Years)</FormLabel>
                        <FormControl>
                          <Input 
                            className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                            type="number" 
                            min="0"
                            placeholder="0" 
                            value={value || 0}
                            onChange={(e) => onChange(parseInt(e.target.value) || 0)}
                            {...rest}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="mt-3 grid gap-4">
                  <FormField
                    control={editForm.control}
                    name="specialization"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Specialization</FormLabel>
                        <FormControl>
                          <Input 
                            className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                            placeholder="Agent specialization" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={editForm.control}
                    name="activeDeployment"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border border-phosphor/30 p-3 bg-obsidian-light/40">
                        <div className="space-y-0.5">
                          <FormLabel className="text-static">Active Deployment</FormLabel>
                          <FormDescription className="text-amber/70">
                            Agent is currently on field assignment
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className="data-[state=checked]:bg-phosphor"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
              
              <FormField
                control={editForm.control}
                name="accessCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-static">Access Code</FormLabel>
                    <FormControl>
                      <Input 
                        className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                        placeholder="Enter new access code (leave blank to keep existing)" 
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription className="text-amber/70">
                      Only fill this to change the access code
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}
                  className="border-phosphor/50 text-phosphor">
                  Cancel
                </Button>
                <Button type="submit" 
                  className="bg-phosphor/10 text-phosphor hover:bg-phosphor/20 border border-phosphor"
                  disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? 'Updating...' : 'Update Member'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="bg-obsidian border-danger/50">
          <DialogHeader>
            <DialogTitle className="text-danger">Confirm Removal</DialogTitle>
            <DialogDescription className="text-static-dark">
              Are you sure you want to remove this team member? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex justify-end space-x-4 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteConfirmOpen(false)}
              className="border-phosphor/50 text-phosphor"
            >
              <X className="h-4 w-4 mr-2" /> Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              className="bg-danger/10 border border-danger text-danger hover:bg-danger/20"
            >
              <Check className="h-4 w-4 mr-2" /> {deleteMutation.isPending ? 'Removing...' : 'Confirm'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeamManagement;