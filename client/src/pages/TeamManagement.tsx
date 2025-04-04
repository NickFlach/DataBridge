import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useTeamStatus } from "@/hooks/useTeamStatus";
import { useWebSocket } from "@/context/WebSocketContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { TeamMember, Objective } from "@/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import VoynichGlyph from "@/components/VoynichGlyph";
import { Link, useLocation } from "wouter";
import AccessCodeManager from "@/components/AccessCodeManager";

// UI Components
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  UserPlus,
  Users,
  UserCog,
  Trash2,
  Edit,
  Save,
  Send,
  PlusCircle,
  AlertTriangle,
  Lock,
  Shield,
  Award,
  BarChart3,
  Folder,
  FileText,
  Clock,
  Laptop,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";

// Schema for adding a new team member
const teamMemberSchema = z.object({
  username: z.string().min(3, { message: "Username must be at least 3 characters" }),
  accessCode: z.string().min(4, { message: "Access code must be at least 4 characters" }),
  role: z.string().min(1, { message: "Role is required" }),
  initials: z.string().min(1, { message: "Initials are required" }).max(3, { message: "Initials cannot exceed 3 characters" }),
  color: z.string().min(1, { message: "Color is required" }),
  status: z.string().optional(),
  codeName: z.string().min(3, { message: "Code name must be at least 3 characters" }),
  clearanceLevel: z.string().min(1, { message: "Clearance level is required" }),
  specialization: z.string().min(3, { message: "Specialization must be at least 3 characters" }),
  fieldExperience: z.coerce.number().min(0, { message: "Field experience must be a positive number" }),
  activeDeployment: z.boolean().default(false),
});

// Schema for mission/objective assignment
const missionAssignmentSchema = z.object({
  title: z.string().min(3, { message: "Title must be at least 3 characters" }),
  description: z.string().min(10, { message: "Description must be at least 10 characters" }),
  priority: z.string().min(1, { message: "Priority is required" }),
  deadline: z.string().optional(),
  securityLevel: z.string().min(1, { message: "Security level is required" }),
  progress: z.number().default(0),
});

type TeamMemberFormValues = z.infer<typeof teamMemberSchema>;
type MissionAssignmentFormValues = z.infer<typeof missionAssignmentSchema>;

const TeamManagement = () => {
  const { user, logout } = useAuth();
  const { teamMembers, isLoading: isTeamLoading } = useTeamStatus();
  const { connect } = useWebSocket();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // Local state
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [selectedTab, setSelectedTab] = useState("profile");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isAssignMissionOpen, setIsAssignMissionOpen] = useState(false);
  const [selectedObjective, setSelectedObjective] = useState<Objective | null>(null);
  const [editingStatus, setEditingStatus] = useState(false);

  // Get objectives for assignment
  const { data: objectives = [], isLoading: isObjectivesLoading } = useQuery<Objective[]>({
    queryKey: ['/api/objectives'],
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
        description: "New agent has been successfully registered in the system",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to add team member",
        description: error.message || "An unexpected error occurred",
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
      setEditingStatus(false);
      toast({
        title: "Agent updated",
        description: "Agent profile has been updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message || "Could not update agent profile",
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
        title: "Agent removed",
        description: "Agent has been successfully removed from the system",
      });
    },
    onError: (error) => {
      toast({
        title: "Removal failed",
        description: error.message || "Could not remove agent from the system",
        variant: "destructive",
      });
    }
  });

  // Mutation for assigning a mission
  const assignMissionMutation = useMutation({
    mutationFn: (data: { title: string, description: string, assignedTo: string, priority: string }) => 
      apiRequest('POST', '/api/objectives', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/objectives'] });
      setIsAssignMissionOpen(false);
      toast({
        title: "Mission assigned",
        description: "New mission has been assigned to the agent",
      });
    },
    onError: (error) => {
      toast({
        title: "Assignment failed",
        description: error.message || "Could not assign mission to agent",
        variant: "destructive",
      });
    }
  });
  
  // Handle logout
  const handleLogout = () => {
    logout();
    setLocation('/');
  };
  
  // Connect to WebSocket when component mounts
  useEffect(() => {
    connect();
  }, [connect]);

  // Form for adding a new team member
  const addForm = useForm<TeamMemberFormValues>({
    resolver: zodResolver(teamMemberSchema),
    defaultValues: {
      username: '',
      accessCode: '',
      role: 'Operator',
      initials: '',
      color: 'phosphor',
      status: 'offline',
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
      status: '',
      codeName: '',
      clearanceLevel: '',
      specialization: '',
      fieldExperience: 0,
      activeDeployment: false
    },
  });

  // Form for assigning missions
  const missionForm = useForm<MissionAssignmentFormValues>({
    resolver: zodResolver(missionAssignmentSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      deadline: '',
      securityLevel: 'LEVEL_1',
      progress: 0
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

  // Handler for updating status only
  const handleStatusUpdate = (status: string) => {
    if (selectedMember) {
      updateMutation.mutate({ 
        id: selectedMember.id, 
        data: { status } 
      });
    }
  };

  // Handler for deleting a team member
  const handleDelete = () => {
    if (selectedMember) {
      deleteMutation.mutate(selectedMember.id);
    }
  };

  // Handler for assigning a mission
  const handleAssignMission = (data: MissionAssignmentFormValues) => {
    if (selectedMember) {
      assignMissionMutation.mutate({
        title: data.title,
        description: data.description,
        assignedTo: selectedMember.username,
        priority: data.priority
      });
    }
  };

  // Reset forms when dialogs open
  useEffect(() => {
    if (isAddDialogOpen) {
      addForm.reset({
        username: '',
        accessCode: '',
        role: 'Operator',
        initials: '',
        color: 'phosphor',
        status: 'offline',
        codeName: '',
        clearanceLevel: 'LEVEL_1',
        specialization: '',
        fieldExperience: 0,
        activeDeployment: false
      });
    }
  }, [isAddDialogOpen, addForm]);

  // Populate edit form when team member is selected for editing
  useEffect(() => {
    if (isEditDialogOpen && selectedMember) {
      editForm.reset({
        username: selectedMember.username,
        role: selectedMember.role,
        initials: selectedMember.initials,
        color: selectedMember.color,
        status: selectedMember.status,
        codeName: selectedMember.codeName,
        clearanceLevel: selectedMember.clearanceLevel,
        specialization: selectedMember.specialization,
        fieldExperience: selectedMember.fieldExperience,
        activeDeployment: selectedMember.activeDeployment
      });
    }
  }, [isEditDialogOpen, selectedMember, editForm]);

  // Reset mission form when dialog opens
  useEffect(() => {
    if (isAssignMissionOpen) {
      missionForm.reset({
        title: '',
        description: '',
        priority: 'medium',
        deadline: '',
        securityLevel: 'LEVEL_1',
        progress: 0
      });
    }
  }, [isAssignMissionOpen, missionForm]);

  // Ensure teamMembers is always an array
  const teamMembersArray: TeamMember[] = Array.isArray(teamMembers) ? teamMembers : [];
  
  // Filter members by status
  const filteredMembers = statusFilter 
    ? teamMembersArray.filter((member: TeamMember) => member.status === statusFilter)
    : teamMembersArray;

  // Handler for selecting a team member
  const handleSelectMember = (member: TeamMember) => {
    setSelectedMember(member);
    setSelectedTab("profile"); // Reset to profile tab when selecting a new member
  };

  // Status option mapping
  const statusOptions = [
    { value: "active", label: "ACTIVE", color: "phosphor" },
    { value: "focused", label: "FOCUSED", color: "amber" },
    { value: "offline", label: "OFFLINE", color: "static-dark" }
  ];

  // Role option mapping
  const roleOptions = [
    { value: "Administrator", label: "Administrator", color: "phosphor" },
    { value: "Analyst", label: "Analyst", color: "amber" },
    { value: "Operator", label: "Operator", color: "static" }
  ];

  // Clearance level mapping
  const clearanceLevels = [
    { value: "LEVEL_1", label: "Level 1 - Standard" },
    { value: "LEVEL_2", label: "Level 2 - Sensitive" },
    { value: "LEVEL_3", label: "Level 3 - Restricted" },
    { value: "LEVEL_4", label: "Level 4 - Confidential" },
    { value: "LEVEL_5", label: "Level 5 - Top Secret" }
  ];

  // Mission priority options
  const priorityOptions = [
    { value: "low", label: "Low Priority", color: "bg-blue-500" },
    { value: "medium", label: "Medium Priority", color: "bg-amber-500" },
    { value: "high", label: "High Priority", color: "bg-red-500" },
    { value: "critical", label: "Critical Priority", color: "bg-purple-500" }
  ];

  return (
    <motion.div 
      className="min-h-screen bg-obsidian"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <header className="border-b border-obsidian-light bg-obsidian-dark p-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link href="/" className="flex items-center space-x-3">
            <div className="relative w-8 h-8">
              <div className="absolute inset-0 border border-phosphor opacity-75 rounded-full"></div>
              <div className="absolute inset-1 border border-amber opacity-50 rounded-full"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-phosphor text-xs font-alien">ES</span>
              </div>
            </div>
            <h1 className="text-phosphor font-alien tracking-wide text-lg">ESCO COMMAND</h1>
          </Link>
        </div>
        
        <div className="flex items-center space-x-2 font-mono text-xs">
          <div className="text-static-dark">
            <span className="text-phosphor">USER:</span> <span className="text-amber">{user?.username}</span>
          </div>
          <Badge className="bg-phosphor text-[8px] ml-2">{user?.role}</Badge>
        </div>
        
        <div className="flex items-center space-x-4">
          <Link href="/" className="text-static-dark text-xs hover:text-static transition">
            BACK TO DASHBOARD
          </Link>
          <button 
            onClick={handleLogout}
            className="text-static-dark text-xs hover:text-static transition"
          >
            EXIT TO LOGIN
          </button>
        </div>
      </header>
      
      <div className="container mx-auto p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="flex items-center space-x-3">
            <VoynichGlyph symbol="⟁" color="phosphor" size="lg" />
            <h2 className="text-phosphor font-alien text-2xl">MISSION CONTROL CENTER</h2>
          </div>
          
          <div className="ml-auto flex items-center space-x-3">
            {user?.role === "Administrator" && <AccessCodeManager />}
            
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-phosphor text-phosphor hover:bg-phosphor hover:bg-opacity-10">
                  <UserPlus className="h-4 w-4 mr-2" /> Register New Agent
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-obsidian border-phosphor max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="text-phosphor flex items-center">
                    <Shield className="h-5 w-5 mr-2" /> 
                    <span>Register New Field Agent</span>
                  </DialogTitle>
                  <DialogDescription className="text-static">
                    Register a new agent with appropriate clearance level and access permissions
                  </DialogDescription>
                </DialogHeader>
                
                <Form {...addForm}>
                  <form onSubmit={addForm.handleSubmit(handleAddSubmit)} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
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
                                type="password"
                                {...field} 
                              />
                            </FormControl>
                            <FormDescription className="text-amber/70 text-xs">
                              Min. 4 characters, for authentication
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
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
                                {roleOptions.map(role => (
                                  <SelectItem key={role.value} value={role.value} className={`text-${role.color}`}>
                                    {role.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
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
                            <FormLabel className="text-static">Interface Color</FormLabel>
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
                    
                    <Separator className="border-phosphor/20" />
                    
                    <div className="space-y-1">
                      <h3 className="text-amber text-sm font-semibold flex items-center">
                        <Lock className="h-4 w-4 mr-2" /> CLASSIFIED PROFILE DATA
                      </h3>
                      <p className="text-static-dark text-xs">Enter additional agent details for classified records</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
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
                      
                      <FormField
                        control={addForm.control}
                        name="clearanceLevel"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-static">Clearance Level</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                                  <SelectValue placeholder="Select clearance" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="bg-obsidian border-phosphor">
                                {clearanceLevels.map(level => (
                                  <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={addForm.control}
                        name="specialization"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-static">Specialization</FormLabel>
                            <FormControl>
                              <Input 
                                className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                                placeholder="e.g. Cryptography, Covert Ops" 
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={addForm.control}
                        name="fieldExperience"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-static">Field Experience (Years)</FormLabel>
                            <FormControl>
                              <Input 
                                className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                                placeholder="e.g. 5" 
                                type="number"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={addForm.control}
                      name="activeDeployment"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between p-3 border border-phosphor/20 rounded-sm">
                          <div className="space-y-0.5">
                            <FormLabel className="text-phosphor">Active Field Deployment</FormLabel>
                            <FormDescription className="text-static-dark text-xs">
                              Agent is currently deployed in the field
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
                    
                    <DialogFooter className="gap-2 sm:gap-0">
                      <Button 
                        type="submit" 
                        className="bg-phosphor hover:bg-phosphor/90 text-black" 
                        disabled={addMutation.isPending}
                      >
                        {addMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Register Agent
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        {/* Main Content */}
        <div className="grid grid-cols-12 gap-4">
          {/* Team List Panel */}
          <div className="col-span-12 lg:col-span-4 bg-obsidian-light/20 rounded-sm border border-obsidian-light/30 overflow-hidden">
            <div className="p-3 border-b border-obsidian-light/30 flex items-center justify-between">
              <div className="flex items-center">
                <Users className="h-4 w-4 mr-2 text-phosphor" />
                <h3 className="text-phosphor font-mono text-sm">AGENT ROSTER</h3>
              </div>
              
              <div className="flex space-x-1">
                <button 
                  onClick={() => setStatusFilter(null)}
                  className={`px-2 py-1 text-xs font-mono rounded-sm ${!statusFilter ? 'bg-phosphor/20 text-phosphor' : 'text-static-dark hover:text-phosphor'}`}
                >
                  ALL
                </button>
                {statusOptions.map(option => (
                  <button 
                    key={option.value}
                    onClick={() => setStatusFilter(option.value)}
                    className={`px-2 py-1 text-xs font-mono rounded-sm ${statusFilter === option.value ? `bg-${option.color}/20 text-${option.color}` : 'text-static-dark hover:text-phosphor'}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="p-3 h-[calc(100vh-240px)] overflow-y-auto scrollbar-thin scrollbar-track-obsidian scrollbar-thumb-phosphor/30">
              {isTeamLoading ? (
                <div className="flex justify-center items-center h-20">
                  <div className="w-6 h-6 border-2 border-phosphor border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredMembers.length === 0 ? (
                    <div className="text-center text-static-dark py-4">
                      NO AGENTS FOUND
                    </div>
                  ) : (
                    filteredMembers.map((member: TeamMember) => (
                      <div 
                        key={member.id}
                        onClick={() => handleSelectMember(member)}
                        className={`p-3 border border-obsidian-light/30 rounded-sm cursor-pointer transition ${selectedMember?.id === member.id ? 'bg-obsidian-dark border-phosphor/30' : 'bg-obsidian-dark/50 hover:bg-obsidian-dark hover:border-phosphor/20'}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-obsidian flex items-center justify-center overflow-hidden border border-obsidian-light/30">
                              <span className={`text-${member.color} text-sm font-mono`}>{member.initials}</span>
                            </div>
                            <div>
                              <div className="text-sm font-mono text-static">{member.username}</div>
                              <div className="flex items-center mt-1">
                                <span className="text-xs font-mono text-static-dark mr-2">{member.role}</span>
                                
                                {member.activeDeployment && (
                                  <Badge variant="outline" className="text-[8px] border-amber text-amber">FIELD</Badge>
                                )}
                                
                                <Badge variant="outline" className="text-[8px] border-phosphor text-phosphor ml-1">
                                  {member.clearanceLevel}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center">
                            {member.status === "active" && (
                              <>
                                <div className="w-2 h-2 bg-phosphor rounded-full relative">
                                  <div className="absolute inset-0 bg-phosphor rounded-full animate-ping-subtle opacity-75"></div>
                                </div>
                                <span className="ml-2 text-xs font-mono text-phosphor">ACTIVE</span>
                              </>
                            )}
                            {member.status === "focused" && (
                              <>
                                <div className="w-2 h-2 bg-amber rounded-full"></div>
                                <span className="ml-2 text-xs font-mono text-amber">FOCUSED</span>
                              </>
                            )}
                            {member.status === "offline" && (
                              <>
                                <div className="w-2 h-2 bg-static-dark rounded-full"></div>
                                <span className="ml-2 text-xs font-mono text-static-dark">OFFLINE</span>
                              </>
                            )}
                          </div>
                        </div>
                        
                        {member.specialization && (
                          <div className="mt-2 text-xs text-static-dark font-mono">
                            <span className="text-static">Specialization:</span> {member.specialization}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
          
          {/* Agent Detail Panel */}
          <div className="col-span-12 lg:col-span-8">
            {selectedMember ? (
              <div className="bg-obsidian-light/20 rounded-sm border border-obsidian-light/30 overflow-y-auto">
                <div className="p-3 border-b border-obsidian-light/30 flex justify-between items-center sticky top-0 bg-obsidian-dark z-10">
                  <div className="flex items-center">
                    <UserCog className="h-4 w-4 mr-2 text-phosphor" />
                    <h3 className="text-phosphor font-mono text-sm">AGENT COMMAND CENTER</h3>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-8 text-xs border-phosphor text-phosphor hover:bg-phosphor/10"
                      onClick={() => setIsEditDialogOpen(true)}
                    >
                      <Edit className="h-3.5 w-3.5 mr-1" /> Edit Profile
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-8 text-xs border-danger text-danger hover:bg-danger/10"
                      onClick={() => setIsDeleteConfirmOpen(true)}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
                    </Button>
                  </div>
                </div>
                
                {/* Agent Details Tabs */}
                <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
                  <TabsList className="bg-obsidian-dark border-b border-obsidian-light/30 w-full justify-start p-0 h-10 rounded-none sticky top-14 z-10">
                    <TabsTrigger 
                      value="profile" 
                      className="data-[state=active]:bg-obsidian border-r border-obsidian-light/30 data-[state=active]:text-phosphor rounded-none h-10"
                    >
                      <div className="flex items-center">
                        <Shield className="h-4 w-4 mr-1" /> Profile
                      </div>
                    </TabsTrigger>
                    <TabsTrigger 
                      value="missions" 
                      className="data-[state=active]:bg-obsidian border-r border-obsidian-light/30 data-[state=active]:text-phosphor rounded-none h-10"
                    >
                      <div className="flex items-center">
                        <Folder className="h-4 w-4 mr-1" /> Assignments
                      </div>
                    </TabsTrigger>
                    <TabsTrigger 
                      value="metrics" 
                      className="data-[state=active]:bg-obsidian border-r border-obsidian-light/30 data-[state=active]:text-phosphor rounded-none h-10"
                    >
                      <div className="flex items-center">
                        <BarChart3 className="h-4 w-4 mr-1" /> Metrics
                      </div>
                    </TabsTrigger>
                    <TabsTrigger 
                      value="communications" 
                      className="data-[state=active]:bg-obsidian border-r border-obsidian-light/30 data-[state=active]:text-phosphor rounded-none h-10"
                    >
                      <div className="flex items-center">
                        <Send className="h-4 w-4 mr-1" /> Communications
                      </div>
                    </TabsTrigger>
                  </TabsList>
                  
                  {/* Profile Tab */}
                  <TabsContent value="profile" className="p-4 m-0 max-h-[calc(100vh-170px)] overflow-y-auto">
                    <div className="grid grid-cols-12 gap-6">
                      <div className="col-span-12 md:col-span-4">
                        <div className="bg-obsidian-dark/80 border border-obsidian-light/20 p-6 rounded-sm flex flex-col items-center text-center">
                          <div className="relative">
                            <div className="w-24 h-24 rounded-full bg-obsidian flex items-center justify-center overflow-hidden border-2 border-obsidian-light">
                              <span className={`text-${selectedMember.color} text-3xl font-mono`}>{selectedMember.initials}</span>
                            </div>
                            
                            {selectedMember.activeDeployment && (
                              <Badge className="absolute -top-2 -right-2 bg-amber text-obsidian">DEPLOYED</Badge>
                            )}
                          </div>
                          
                          <h2 className="text-xl font-mono text-phosphor mt-4 flex items-center">
                            {selectedMember.username}
                          </h2>
                          
                          <div className="text-sm mt-2">
                            <Badge variant="outline" className="border-phosphor text-phosphor text-xs mt-1">
                              {selectedMember.role}
                            </Badge>
                          </div>
                          
                          <div className="mt-3 flex flex-col space-y-1 w-full">
                            <div className="text-xs text-static-dark flex items-center justify-between">
                              <span>CODE NAME:</span>
                              <span className="text-static">{selectedMember.codeName || "UNASSIGNED"}</span>
                            </div>
                            <div className="text-xs text-static-dark flex items-center justify-between">
                              <span>CLEARANCE:</span>
                              <span className="text-phosphor">{selectedMember.clearanceLevel || "LEVEL_1"}</span>
                            </div>
                            <div className="text-xs text-static-dark flex items-center justify-between">
                              <span>FIELD EXP:</span>
                              <span className="text-static">{selectedMember.fieldExperience || 0} YEARS</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="mt-4 bg-obsidian-dark/80 border border-obsidian-light/20 p-4 rounded-sm">
                          <h3 className="text-sm font-mono text-phosphor mb-3 flex items-center">
                            <Clock className="h-4 w-4 mr-2" /> STATUS CONTROL
                          </h3>
                          
                          {editingStatus ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-3 gap-2">
                                {statusOptions.map(option => (
                                  <Button
                                    key={option.value}
                                    variant="outline"
                                    size="sm"
                                    className={`text-xs ${selectedMember.status === option.value ? `border-${option.color} text-${option.color}` : 'border-obsidian-light text-static-dark'}`}
                                    onClick={() => handleStatusUpdate(option.value)}
                                  >
                                    {option.label}
                                  </Button>
                                ))}
                              </div>
                              
                              <div className="flex justify-end space-x-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-xs border-static-dark text-static-dark"
                                  onClick={() => setEditingStatus(false)}
                                >
                                  <XCircle className="h-3.5 w-3.5 mr-1" /> Cancel
                                </Button>
                                
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-xs border-phosphor text-phosphor"
                                  onClick={() => setEditingStatus(false)}
                                  disabled={updateMutation.isPending}
                                >
                                  {updateMutation.isPending ? (
                                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                  ) : (
                                    <CheckCircle className="h-3.5 w-3.5 mr-1" />
                                  )}
                                  Done
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  {selectedMember.status === "active" && (
                                    <>
                                      <div className="w-3 h-3 bg-phosphor rounded-full relative">
                                        <div className="absolute inset-0 bg-phosphor rounded-full animate-ping-subtle opacity-75"></div>
                                      </div>
                                      <span className="text-sm font-mono text-phosphor">ACTIVE</span>
                                    </>
                                  )}
                                  {selectedMember.status === "focused" && (
                                    <>
                                      <div className="w-3 h-3 bg-amber rounded-full"></div>
                                      <span className="text-sm font-mono text-amber">FOCUSED</span>
                                    </>
                                  )}
                                  {selectedMember.status === "offline" && (
                                    <>
                                      <div className="w-3 h-3 bg-static-dark rounded-full"></div>
                                      <span className="text-sm font-mono text-static-dark">OFFLINE</span>
                                    </>
                                  )}
                                </div>
                                
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-xs border-phosphor text-phosphor"
                                  onClick={() => setEditingStatus(true)}
                                >
                                  <Edit className="h-3.5 w-3.5 mr-1" /> Change
                                </Button>
                              </div>
                              
                              <div className="mt-3 text-xs text-static-dark">
                                <span>LAST ACTIVITY: </span>
                                <span className="text-static">4:23:17 AGO</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="col-span-12 md:col-span-8 space-y-4">
                        <div className="bg-obsidian-dark/80 border border-obsidian-light/20 p-4 rounded-sm">
                          <h3 className="text-sm font-mono text-phosphor mb-3 flex items-center">
                            <Shield className="h-4 w-4 mr-2" /> SECURE AGENT PROFILE
                          </h3>
                          
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-3">
                              <div>
                                <label className="text-xs text-static-dark font-mono">SPECIALIZATION</label>
                                <p className="text-static font-mono mt-1">{selectedMember.specialization || "Not specified"}</p>
                              </div>
                              
                              <div>
                                <label className="text-xs text-static-dark font-mono">FIELD EXPERIENCE</label>
                                <p className="text-static font-mono mt-1">{selectedMember.fieldExperience || 0} years</p>
                              </div>
                              
                              <div>
                                <label className="text-xs text-static-dark font-mono">CURRENT DEPLOYMENT</label>
                                <p className="text-static font-mono mt-1">{selectedMember.activeDeployment ? "Active field deployment" : "Not currently deployed"}</p>
                              </div>
                            </div>
                            
                            <div className="space-y-3">
                              <div>
                                <label className="text-xs text-static-dark font-mono">CLEARANCE LEVEL</label>
                                <div className="flex items-center mt-1">
                                  <Badge variant="outline" className="border-phosphor text-phosphor text-xs">
                                    {selectedMember.clearanceLevel || "LEVEL_1"}
                                  </Badge>
                                  <span className="ml-2 text-xs text-static-dark font-mono">
                                    {selectedMember.clearanceLevel === "LEVEL_5" && "TOP SECRET"}
                                    {selectedMember.clearanceLevel === "LEVEL_4" && "CONFIDENTIAL"}
                                    {selectedMember.clearanceLevel === "LEVEL_3" && "RESTRICTED"}
                                    {selectedMember.clearanceLevel === "LEVEL_2" && "SENSITIVE"}
                                    {selectedMember.clearanceLevel === "LEVEL_1" && "STANDARD"}
                                  </span>
                                </div>
                              </div>
                              
                              <div>
                                <label className="text-xs text-static-dark font-mono">ACCESS PERMISSIONS</label>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  <Badge variant="outline" className="border-static text-static text-xs">Files</Badge>
                                  <Badge variant="outline" className="border-static text-static text-xs">Missions</Badge>
                                  <Badge variant="outline" className="border-static text-static text-xs">Comms</Badge>
                                  {selectedMember.clearanceLevel === "LEVEL_4" || selectedMember.clearanceLevel === "LEVEL_5" ? (
                                    <Badge variant="outline" className="border-amber text-amber text-xs">Crypto</Badge>
                                  ) : null}
                                  {selectedMember.clearanceLevel === "LEVEL_5" ? (
                                    <Badge variant="outline" className="border-danger text-danger text-xs">Admin</Badge>
                                  ) : null}
                                </div>
                              </div>
                              
                              <div>
                                <label className="text-xs text-static-dark font-mono">REPORT TO</label>
                                <p className="text-static font-mono mt-1">
                                  {selectedMember.role === "Administrator" ? "COMMAND" : "ADMINISTRATOR"}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-obsidian-dark/80 border border-obsidian-light/20 p-4 rounded-sm">
                          <h3 className="text-sm font-mono text-phosphor mb-3 flex items-center">
                            <Award className="h-4 w-4 mr-2" /> SKILLS & QUALIFICATIONS
                          </h3>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="text-xs text-static-dark font-mono">PRIMARY SKILLS</label>
                              <div className="mt-2 space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-static font-mono">Data Analysis</span>
                                  <div className="h-1.5 w-full max-w-40 bg-obsidian-light overflow-hidden rounded-sm">
                                    <div className="h-full bg-phosphor" style={{ width: `${selectedMember.fieldExperience ? Math.min(selectedMember.fieldExperience * 10, 100) : 70}%` }}></div>
                                  </div>
                                </div>
                                
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-static font-mono">Field Operations</span>
                                  <div className="h-1.5 w-full max-w-40 bg-obsidian-light overflow-hidden rounded-sm">
                                    <div className="h-full bg-amber" style={{ width: `${selectedMember.fieldExperience ? Math.min(selectedMember.fieldExperience * 8, 100) : 85}%` }}></div>
                                  </div>
                                </div>
                                
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-static font-mono">Encryption</span>
                                  <div className="h-1.5 w-full max-w-40 bg-obsidian-light overflow-hidden rounded-sm">
                                    <div className="h-full bg-phosphor" style={{ width: `${selectedMember.role === 'Analyst' ? 90 : 60}%` }}></div>
                                  </div>
                                </div>
                                
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-static font-mono">Tactical Planning</span>
                                  <div className="h-1.5 w-full max-w-40 bg-obsidian-light overflow-hidden rounded-sm">
                                    <div className="h-full bg-danger" style={{ width: `${selectedMember.role === 'Administrator' ? 88 : 55}%` }}></div>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            <div>
                              <label className="text-xs text-static-dark font-mono">CLEARANCES & CERTIFICATIONS</label>
                              <div className="mt-2 space-y-1.5">
                                <div className="flex items-center">
                                  <div className="w-1.5 h-1.5 rounded-full bg-phosphor mr-2"></div>
                                  <span className="text-xs text-static font-mono">Advanced Cryptographic Access</span>
                                </div>
                                
                                <div className="flex items-center">
                                  <div className="w-1.5 h-1.5 rounded-full bg-phosphor mr-2"></div>
                                  <span className="text-xs text-static font-mono">Field Operations Certified</span>
                                </div>
                                
                                <div className="flex items-center">
                                  <div className="w-1.5 h-1.5 rounded-full bg-static-dark mr-2"></div>
                                  <span className="text-xs text-static-dark font-mono">Tactical Response Training</span>
                                </div>
                                
                                {selectedMember.clearanceLevel === "LEVEL_5" && (
                                  <div className="flex items-center">
                                    <div className="w-1.5 h-1.5 rounded-full bg-amber mr-2"></div>
                                    <span className="text-xs text-amber font-mono">Command Authority Protocol</span>
                                  </div>
                                )}
                                
                                {selectedMember.clearanceLevel === "LEVEL_5" && (
                                  <div className="flex items-center">
                                    <div className="w-1.5 h-1.5 rounded-full bg-danger mr-2"></div>
                                    <span className="text-xs text-danger font-mono">Executive Override Access</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-obsidian-dark/80 border border-obsidian-light/20 p-4 rounded-sm">
                          <div className="flex justify-between items-center">
                            <h3 className="text-sm font-mono text-phosphor flex items-center">
                              <Laptop className="h-4 w-4 mr-2" /> AGENT COMMAND ACTIONS
                            </h3>
                          </div>
                          
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button 
                              variant="outline" 
                              className="border-phosphor text-phosphor hover:bg-phosphor/10"
                              onClick={() => setIsAssignMissionOpen(true)}
                            >
                              <PlusCircle className="h-4 w-4 mr-2" /> Assign Mission
                            </Button>
                            
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  className="border-amber text-amber hover:bg-amber/10"
                                >
                                  <FileText className="h-4 w-4 mr-2" /> Field Report
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="bg-obsidian border-amber max-w-2xl">
                                <DialogHeader>
                                  <DialogTitle className="text-amber flex items-center">
                                    <FileText className="h-5 w-5 mr-2" /> 
                                    <span>Field Operation Report</span>
                                  </DialogTitle>
                                  <DialogDescription className="text-static">
                                    Field intelligence report for Agent {selectedMember.codeName || selectedMember.username}
                                  </DialogDescription>
                                </DialogHeader>
                                
                                <div className="space-y-4">
                                  <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                    <div className="flex justify-between items-center">
                                      <div className="flex items-center">
                                        <Badge variant="outline" className="border-amber text-amber">OPERATION NIGHTFALL</Badge>
                                        <span className="ml-2 text-xs text-static-dark">Report #NF-{Math.floor(Math.random() * 9000) + 1000}</span>
                                      </div>
                                      <div className="text-xs text-static-dark">Date: {new Date().toLocaleDateString()}</div>
                                    </div>
                                    
                                    <div className="mt-4 space-y-2">
                                      <div>
                                        <h4 className="text-sm text-amber font-mono">MISSION SUMMARY</h4>
                                        <p className="text-static text-xs mt-1">Tactical extraction of intelligence assets from compromised location. Operation required covert infiltration and secure exfiltration under active threat conditions.</p>
                                      </div>
                                      
                                      <div>
                                        <h4 className="text-sm text-amber font-mono">EXECUTION DETAILS</h4>
                                        <ul className="text-static text-xs mt-1 space-y-1">
                                          <li>• Successful infiltration via secondary access point</li>
                                          <li>• Assets secured at 0400 hours</li>
                                          <li>• Hostiles encountered during extraction phase</li>
                                          <li>• Tactical diversion deployed to enable safe exfiltration</li>
                                          <li>• All team members successfully extracted</li>
                                        </ul>
                                      </div>
                                      
                                      <div>
                                        <h4 className="text-sm text-amber font-mono">INTELLIGENCE ACQUIRED</h4>
                                        <p className="text-static text-xs mt-1">
                                          <span className="text-phosphor">CLASSIFIED</span> - Requires Level {selectedMember.clearanceLevel?.replace('LEVEL_', '')} access or higher for full report
                                        </p>
                                      </div>
                                      
                                      <div>
                                        <h4 className="text-sm text-amber font-mono">ASSESSMENT</h4>
                                        <div className="grid grid-cols-3 gap-2 mt-1">
                                          <div className="p-2 bg-obsidian rounded-sm">
                                            <div className="text-phosphor text-xs">PERFORMANCE</div>
                                            <div className="text-lg text-phosphor">94%</div>
                                          </div>
                                          <div className="p-2 bg-obsidian rounded-sm">
                                            <div className="text-amber text-xs">RISK FACTOR</div>
                                            <div className="text-lg text-amber">MEDIUM</div>
                                          </div>
                                          <div className="p-2 bg-obsidian rounded-sm">
                                            <div className="text-static text-xs">OUTCOME</div>
                                            <div className="text-lg text-static">SUCCESS</div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="text-right">
                                    <Button className="bg-amber hover:bg-amber/90 text-black">Download Full Report</Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                            
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  className="border-static text-static hover:bg-static/10"
                                >
                                  <BarChart3 className="h-4 w-4 mr-2" /> Performance Review
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="bg-obsidian border-static max-w-2xl">
                                <DialogHeader>
                                  <DialogTitle className="text-static flex items-center">
                                    <BarChart3 className="h-5 w-5 mr-2" /> 
                                    <span>Agent Performance Review</span>
                                  </DialogTitle>
                                  <DialogDescription className="text-static-dark">
                                    Quarterly assessment for Agent {selectedMember.codeName || selectedMember.username}
                                  </DialogDescription>
                                </DialogHeader>
                                
                                <div className="space-y-4">
                                  <div className="grid grid-cols-3 gap-3">
                                    <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                      <div className="text-static text-sm">Overall Rating</div>
                                      <div className="text-3xl text-phosphor mt-2">9.4</div>
                                      <div className="text-xs text-static-dark mt-1">Out of 10.0</div>
                                    </div>
                                    
                                    <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                      <div className="text-static text-sm">Last Period</div>
                                      <div className="text-3xl text-amber mt-2">9.1</div>
                                      <div className="text-xs text-phosphor mt-1">+0.3 Improvement</div>
                                    </div>
                                    
                                    <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                      <div className="text-static text-sm">Team Ranking</div>
                                      <div className="text-3xl text-phosphor mt-2">#1</div>
                                      <div className="text-xs text-static-dark mt-1">Top performer</div>
                                    </div>
                                  </div>
                                  
                                  <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                    <h4 className="text-sm text-static font-mono mb-3">PERFORMANCE METRICS</h4>
                                    <div className="space-y-2">
                                      <div>
                                        <div className="flex justify-between text-xs">
                                          <span className="text-static-dark">Mission Success Rate</span>
                                          <span className="text-phosphor">97%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm mt-1">
                                          <div className="h-full bg-phosphor" style={{ width: '97%' }}></div>
                                        </div>
                                      </div>
                                      
                                      <div>
                                        <div className="flex justify-between text-xs">
                                          <span className="text-static-dark">Intelligence Quality</span>
                                          <span className="text-phosphor">92%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm mt-1">
                                          <div className="h-full bg-phosphor" style={{ width: '92%' }}></div>
                                        </div>
                                      </div>
                                      
                                      <div>
                                        <div className="flex justify-between text-xs">
                                          <span className="text-static-dark">Protocol Adherence</span>
                                          <span className="text-phosphor">95%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm mt-1">
                                          <div className="h-full bg-phosphor" style={{ width: '95%' }}></div>
                                        </div>
                                      </div>
                                      
                                      <div>
                                        <div className="flex justify-between text-xs">
                                          <span className="text-static-dark">Team Collaboration</span>
                                          <span className="text-amber">88%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm mt-1">
                                          <div className="h-full bg-amber" style={{ width: '88%' }}></div>
                                        </div>
                                      </div>
                                      
                                      <div>
                                        <div className="flex justify-between text-xs">
                                          <span className="text-static-dark">Resource Utilization</span>
                                          <span className="text-phosphor">93%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm mt-1">
                                          <div className="h-full bg-phosphor" style={{ width: '93%' }}></div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                    <h4 className="text-sm text-static font-mono mb-2">REVIEWER COMMENTS</h4>
                                    <p className="text-static-dark text-xs">
                                      Agent {selectedMember.codeName || selectedMember.username} continues to exceed expectations in mission execution and tactical assessments. Notable improvement in resource utilization this quarter. Recommend focused development in team leadership skills to maximize potential for command roles. Eligible for immediate security clearance review.
                                    </p>
                                  </div>
                                  
                                  <div className="flex justify-between">
                                    <Button variant="outline" className="border-static text-static">View Full History</Button>
                                    <Button className="bg-static hover:bg-static/90 text-black">Update IDP</Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                            
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  className="border-danger text-danger hover:bg-danger/10"
                                >
                                  <AlertTriangle className="h-4 w-4 mr-2" /> Security Audit
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="bg-obsidian border-danger max-w-2xl">
                                <DialogHeader>
                                  <DialogTitle className="text-danger flex items-center">
                                    <AlertTriangle className="h-5 w-5 mr-2" /> 
                                    <span>Security Clearance Audit</span>
                                  </DialogTitle>
                                  <DialogDescription className="text-static-dark">
                                    Comprehensive security assessment for {selectedMember.username} ({selectedMember.codeName})
                                  </DialogDescription>
                                </DialogHeader>
                                
                                <div className="space-y-4">
                                  <div className="p-2 bg-danger/10 border border-danger/30 rounded-sm">
                                    <div className="flex items-center text-danger">
                                      <Lock className="h-4 w-4 mr-2" />
                                      <span className="text-sm">LEVEL {selectedMember.clearanceLevel?.replace('LEVEL_', '')} CLEARANCE REQUIRED</span>
                                    </div>
                                  </div>
                                  
                                  <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                    <h4 className="text-sm text-danger font-mono mb-3">SECURITY VERIFICATION</h4>
                                    <div className="grid grid-cols-2 gap-3">
                                      <div>
                                        <div className="text-xs text-static-dark mb-1">Biometric Match</div>
                                        <div className="text-phosphor flex items-center">
                                          <CheckCircle className="h-3.5 w-3.5 mr-1" /> VERIFIED
                                        </div>
                                      </div>
                                      
                                      <div>
                                        <div className="text-xs text-static-dark mb-1">Access Logs</div>
                                        <div className="text-phosphor flex items-center">
                                          <CheckCircle className="h-3.5 w-3.5 mr-1" /> COMPLIANT
                                        </div>
                                      </div>
                                      
                                      <div>
                                        <div className="text-xs text-static-dark mb-1">Background Check</div>
                                        <div className="text-phosphor flex items-center">
                                          <CheckCircle className="h-3.5 w-3.5 mr-1" /> VERIFIED
                                        </div>
                                      </div>
                                      
                                      <div>
                                        <div className="text-xs text-static-dark mb-1">Threat Assessment</div>
                                        <div className="text-amber flex items-center">
                                          <AlertTriangle className="h-3.5 w-3.5 mr-1" /> LOW RISK
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                    <h4 className="text-sm text-danger font-mono mb-3">ACCESS CONTROL ASSESSMENT</h4>
                                    <div className="space-y-2">
                                      <div className="flex justify-between text-xs">
                                        <div className="flex items-center">
                                          <div className="w-4 h-4 bg-obsidian-light rounded-full flex items-center justify-center">
                                            <div className="w-2 h-2 bg-phosphor rounded-full"></div>
                                          </div>
                                          <span className="ml-2 text-static">Main Command Center</span>
                                        </div>
                                        <span className="text-phosphor">ACCESS GRANTED</span>
                                      </div>
                                      
                                      <div className="flex justify-between text-xs">
                                        <div className="flex items-center">
                                          <div className="w-4 h-4 bg-obsidian-light rounded-full flex items-center justify-center">
                                            <div className="w-2 h-2 bg-phosphor rounded-full"></div>
                                          </div>
                                          <span className="ml-2 text-static">Field Operations Database</span>
                                        </div>
                                        <span className="text-phosphor">ACCESS GRANTED</span>
                                      </div>
                                      
                                      <div className="flex justify-between text-xs">
                                        <div className="flex items-center">
                                          <div className="w-4 h-4 bg-obsidian-light rounded-full flex items-center justify-center">
                                            <div className="w-2 h-2 bg-phosphor rounded-full"></div>
                                          </div>
                                          <span className="ml-2 text-static">Team Communications</span>
                                        </div>
                                        <span className="text-phosphor">ACCESS GRANTED</span>
                                      </div>
                                      
                                      <div className="flex justify-between text-xs">
                                        <div className="flex items-center">
                                          <div className="w-4 h-4 bg-obsidian-light rounded-full flex items-center justify-center">
                                            <div className="w-2 h-2 bg-amber rounded-full"></div>
                                          </div>
                                          <span className="ml-2 text-static">Cryptographic Systems</span>
                                        </div>
                                        <span className="text-amber">LIMITED ACCESS</span>
                                      </div>
                                      
                                      <div className="flex justify-between text-xs">
                                        <div className="flex items-center">
                                          <div className="w-4 h-4 bg-obsidian-light rounded-full flex items-center justify-center">
                                            <div className="w-2 h-2 bg-danger rounded-full"></div>
                                          </div>
                                          <span className="ml-2 text-static">Executive Override</span>
                                        </div>
                                        <span className="text-danger">ACCESS RESTRICTED</span>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  <div className="bg-obsidian-dark/80 p-3 rounded-sm border border-obsidian-light/20">
                                    <h4 className="text-sm text-danger font-mono mb-2">CLEARANCE RECOMMENDATION</h4>
                                    <div className="flex items-center space-x-2">
                                      <div className="text-phosphor">MAINTAIN CURRENT CLEARANCE</div>
                                      <Badge className="bg-phosphor text-black">APPROVED</Badge>
                                    </div>
                                    <p className="text-static-dark text-xs mt-2">
                                      Next security review scheduled in 90 days. No security concerns detected in current assessment period.
                                    </p>
                                  </div>
                                  
                                  <div className="flex justify-between">
                                    <Button variant="outline" className="border-danger text-danger">Request Escalation</Button>
                                    <Button className="bg-danger hover:bg-danger/90 text-white">Print Audit Report</Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                            
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  className="border-phosphor text-phosphor hover:bg-phosphor/10"
                                >
                                  <Award className="h-4 w-4 mr-2" /> Individual Development Plan
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="bg-obsidian border-phosphor max-w-4xl">
                                <DialogHeader>
                                  <DialogTitle className="text-phosphor flex items-center">
                                    <Award className="h-5 w-5 mr-2" /> 
                                    <span>Individual Development Plan (IDP)</span>
                                  </DialogTitle>
                                  <DialogDescription className="text-static-dark">
                                    Career progression and skill development plan for {selectedMember.username}
                                  </DialogDescription>
                                </DialogHeader>
                                
                                <div className="space-y-4">
                                  <div className="flex justify-between">
                                    <div className="flex items-center space-x-3">
                                      <div className="w-12 h-12 rounded-full bg-obsidian flex items-center justify-center overflow-hidden border border-obsidian-light">
                                        <span className={`text-${selectedMember.color} text-xl font-mono`}>{selectedMember.initials}</span>
                                      </div>
                                      <div>
                                        <h3 className="text-phosphor font-mono">{selectedMember.username}</h3>
                                        <div className="text-static-dark text-sm">{selectedMember.role} • {selectedMember.specialization}</div>
                                      </div>
                                    </div>
                                    
                                    <div className="text-right">
                                      <div className="text-static-dark text-sm">Current Level</div>
                                      <div className="text-phosphor text-lg">SENIOR OPERATIVE</div>
                                      <div className="text-amber text-xs">Active for {selectedMember.fieldExperience} years</div>
                                    </div>
                                  </div>
                                  
                                  <Tabs defaultValue="development">
                                    <TabsList className="bg-obsidian-dark w-full">
                                      <TabsTrigger value="development">Development Goals</TabsTrigger>
                                      <TabsTrigger value="training">Training Plan</TabsTrigger>
                                      <TabsTrigger value="career">Career Path</TabsTrigger>
                                      <TabsTrigger value="certification">Certifications</TabsTrigger>
                                    </TabsList>
                                    
                                    <TabsContent value="development" className="mt-4 space-y-4">
                                      <div className="bg-obsidian-dark/80 p-4 rounded-sm border border-obsidian-light/20">
                                        <div className="flex justify-between items-center mb-3">
                                          <h4 className="text-sm text-phosphor font-mono">SHORT-TERM OBJECTIVES (0-6 MONTHS)</h4>
                                          <Button variant="outline" size="sm" className="h-7 border-phosphor text-phosphor text-xs">
                                            <PlusCircle className="h-3 w-3 mr-1" /> Add Objective
                                          </Button>
                                        </div>
                                        
                                        <div className="space-y-3">
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between items-start">
                                              <div>
                                                <h5 className="text-phosphor text-sm">Advanced Tactical Assessment Certification</h5>
                                                <p className="text-static-dark text-xs mt-1">Complete advanced field assessment training and obtain Level 3 certification.</p>
                                              </div>
                                              <Badge className="bg-amber">IN PROGRESS</Badge>
                                            </div>
                                            <div className="mt-2">
                                              <div className="flex justify-between text-xs mb-1">
                                                <span className="text-static-dark">Progress</span>
                                                <span className="text-static">65%</span>
                                              </div>
                                              <div className="h-1.5 w-full bg-obsidian-light/50 overflow-hidden rounded-sm">
                                                <div className="h-full bg-amber" style={{ width: '65%' }}></div>
                                              </div>
                                            </div>
                                          </div>
                                          
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between items-start">
                                              <div>
                                                <h5 className="text-phosphor text-sm">Field Team Leadership</h5>
                                                <p className="text-static-dark text-xs mt-1">Successfully lead three field operations as primary commander.</p>
                                              </div>
                                              <Badge className="bg-amber">IN PROGRESS</Badge>
                                            </div>
                                            <div className="mt-2">
                                              <div className="flex justify-between text-xs mb-1">
                                                <span className="text-static-dark">Progress</span>
                                                <span className="text-static">33%</span>
                                              </div>
                                              <div className="h-1.5 w-full bg-obsidian-light/50 overflow-hidden rounded-sm">
                                                <div className="h-full bg-phosphor" style={{ width: '33%' }}></div>
                                              </div>
                                            </div>
                                          </div>
                                          
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between items-start">
                                              <div>
                                                <h5 className="text-phosphor text-sm">Cryptographic Systems Proficiency</h5>
                                                <p className="text-static-dark text-xs mt-1">Complete advanced cryptographic systems training and field application.</p>
                                              </div>
                                              <Badge className="bg-static-dark">PLANNED</Badge>
                                            </div>
                                            <div className="mt-2">
                                              <div className="flex justify-between text-xs mb-1">
                                                <span className="text-static-dark">Progress</span>
                                                <span className="text-static">0%</span>
                                              </div>
                                              <div className="h-1.5 w-full bg-obsidian-light/50 overflow-hidden rounded-sm">
                                                <div className="h-full bg-phosphor" style={{ width: '0%' }}></div>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                      
                                      <div className="bg-obsidian-dark/80 p-4 rounded-sm border border-obsidian-light/20">
                                        <div className="flex justify-between items-center mb-3">
                                          <h4 className="text-sm text-phosphor font-mono">LONG-TERM OBJECTIVES (6-18 MONTHS)</h4>
                                          <Button variant="outline" size="sm" className="h-7 border-phosphor text-phosphor text-xs">
                                            <PlusCircle className="h-3 w-3 mr-1" /> Add Objective
                                          </Button>
                                        </div>
                                        
                                        <div className="space-y-3">
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between items-start">
                                              <div>
                                                <h5 className="text-phosphor text-sm">Command Track Qualification</h5>
                                                <p className="text-static-dark text-xs mt-1">Complete command qualification assessment and strategic oversight certification.</p>
                                              </div>
                                              <Badge className="bg-static-dark">PLANNED</Badge>
                                            </div>
                                          </div>
                                          
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between items-start">
                                              <div>
                                                <h5 className="text-phosphor text-sm">Security Clearance Advancement</h5>
                                                <p className="text-static-dark text-xs mt-1">Qualify for and obtain Level {parseInt(selectedMember.clearanceLevel?.replace('LEVEL_', '') || '1') + 1} security clearance.</p>
                                              </div>
                                              <Badge className="bg-static-dark">PLANNED</Badge>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                      
                                      <div className="flex justify-end space-x-2">
                                        <Button variant="outline" className="border-static text-static">Print Plan</Button>
                                        <Button className="bg-phosphor hover:bg-phosphor/90 text-black">Schedule Review</Button>
                                      </div>
                                    </TabsContent>
                                    
                                    <TabsContent value="training" className="mt-4 space-y-4">
                                      <div className="bg-obsidian-dark/80 p-4 rounded-sm border border-obsidian-light/20">
                                        <h4 className="text-sm text-phosphor font-mono mb-3">SCHEDULED TRAINING</h4>
                                        <div className="space-y-3">
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between">
                                              <div className="text-sm text-phosphor">Tactical Leadership Seminar</div>
                                              <Badge className="bg-phosphor">CONFIRMED</Badge>
                                            </div>
                                            <p className="text-static-dark text-xs mt-1">Advanced leadership training for field operations commanders. Includes tactical decision making under pressure and team coordination.</p>
                                            <div className="mt-2 flex justify-between text-xs text-static-dark">
                                              <div className="flex items-center">
                                                <Clock className="h-3 w-3 mr-1" /> 
                                                <span>20-24 June, 2025</span>
                                              </div>
                                              <div>Location: HQ Training Facility</div>
                                            </div>
                                          </div>
                                          
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between">
                                              <div className="text-sm text-phosphor">Advanced Encryption Systems</div>
                                              <Badge className="bg-amber">PENDING</Badge>
                                            </div>
                                            <p className="text-static-dark text-xs mt-1">High-level cryptographic systems training and implementation exercises. Requires security clearance verification.</p>
                                            <div className="mt-2 flex justify-between text-xs text-static-dark">
                                              <div className="flex items-center">
                                                <Clock className="h-3 w-3 mr-1" /> 
                                                <span>15-30 July, 2025</span>
                                              </div>
                                              <div>Location: Remote Secure Facility</div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                      
                                      <div className="bg-obsidian-dark/80 p-4 rounded-sm border border-obsidian-light/20">
                                        <h4 className="text-sm text-phosphor font-mono mb-3">RECOMMENDED TRAINING</h4>
                                        <div className="space-y-3">
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="text-sm text-phosphor">Strategic Command Operations</div>
                                            <p className="text-static-dark text-xs mt-1">Comprehensive command-level operational strategy and execution training. Required for command track progression.</p>
                                            <div className="mt-2 flex items-center space-x-2">
                                              <Button variant="outline" size="sm" className="h-7 text-xs border-phosphor text-phosphor">View Details</Button>
                                              <Button size="sm" className="h-7 text-xs bg-phosphor text-black">Request Enrollment</Button>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </TabsContent>
                                    
                                    <TabsContent value="career" className="mt-4">
                                      <div className="bg-obsidian-dark/80 p-4 rounded-sm border border-obsidian-light/20">
                                        <h4 className="text-sm text-phosphor font-mono mb-4">CAREER PROGRESSION PATH</h4>
                                        
                                        <div className="relative">
                                          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-obsidian-light/20"></div>
                                          
                                          <div className="relative pl-10 pb-6">
                                            <div className="absolute left-[14px] top-1 w-3 h-3 rounded-full border-2 border-phosphor bg-obsidian"></div>
                                            <div className="bg-obsidian p-3 rounded-sm border border-obsidian-light/10">
                                              <div className="text-sm text-phosphor">Current: Senior Operative</div>
                                              <p className="text-static-dark text-xs mt-1">Advanced field agent with specialized expertise and independent operational capacity.</p>
                                              <div className="mt-2 text-xs text-static">Time in role: 3 years, 2 months</div>
                                            </div>
                                          </div>
                                          
                                          <div className="relative pl-10 pb-6">
                                            <div className="absolute left-[14px] top-1 w-3 h-3 rounded-full border-2 border-amber bg-obsidian"></div>
                                            <div className="bg-obsidian p-3 rounded-sm border border-obsidian-light/10">
                                              <div className="text-sm text-amber">Next: Field Commander</div>
                                              <p className="text-static-dark text-xs mt-1">Tactical leader responsible for field team coordination and mission execution.</p>
                                              <div className="mt-2 text-xs text-amber">Estimated timeframe: 6-9 months</div>
                                            </div>
                                          </div>
                                          
                                          <div className="relative pl-10">
                                            <div className="absolute left-[14px] top-1 w-3 h-3 rounded-full border-2 border-static-dark bg-obsidian"></div>
                                            <div className="bg-obsidian p-3 rounded-sm border border-obsidian-light/10">
                                              <div className="text-sm text-static-dark">Future: Operations Director</div>
                                              <p className="text-static-dark text-xs mt-1">Strategic oversight of multiple teams and high-level mission planning.</p>
                                              <div className="mt-2 text-xs text-static-dark">Estimated timeframe: 2-3 years</div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </TabsContent>
                                    
                                    <TabsContent value="certification" className="mt-4">
                                      <div className="bg-obsidian-dark/80 p-4 rounded-sm border border-obsidian-light/20">
                                        <h4 className="text-sm text-phosphor font-mono mb-3">CURRENT CERTIFICATIONS</h4>
                                        
                                        <div className="space-y-3">
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between">
                                              <div className="text-sm text-phosphor">Field Operations Level 3</div>
                                              <div className="text-xs text-static-dark">Issued: 2023-08-15</div>
                                            </div>
                                            <p className="text-static-dark text-xs mt-1">Advanced tactical operations and field deployment certification.</p>
                                            <div className="mt-2 flex items-center space-x-1 text-xs">
                                              <Badge variant="outline" className="border-phosphor text-phosphor">ACTIVE</Badge>
                                              <span className="text-static-dark">Valid until: 2026-08-15</span>
                                            </div>
                                          </div>
                                          
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between">
                                              <div className="text-sm text-phosphor">Cryptographic Systems Level 2</div>
                                              <div className="text-xs text-static-dark">Issued: 2024-03-10</div>
                                            </div>
                                            <p className="text-static-dark text-xs mt-1">Intermediate cryptographic operations and secure communications protocols.</p>
                                            <div className="mt-2 flex items-center space-x-1 text-xs">
                                              <Badge variant="outline" className="border-phosphor text-phosphor">ACTIVE</Badge>
                                              <span className="text-static-dark">Valid until: 2027-03-10</span>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                      
                                      <div className="bg-obsidian-dark/80 p-4 rounded-sm border border-obsidian-light/20 mt-4">
                                        <h4 className="text-sm text-phosphor font-mono mb-3">CERTIFICATION TARGETS</h4>
                                        
                                        <div className="space-y-3">
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between">
                                              <div className="text-sm text-amber">Tactical Team Leadership</div>
                                              <Badge className="bg-amber">IN PROGRESS</Badge>
                                            </div>
                                            <p className="text-static-dark text-xs mt-1">Leadership certification for tactical team command and field operation coordination.</p>
                                            <div className="mt-2 flex items-center space-x-1 text-xs">
                                              <span className="text-static-dark">Scheduled completion: September 2025</span>
                                            </div>
                                          </div>
                                          
                                          <div className="p-3 bg-obsidian rounded-sm border border-obsidian-light/10">
                                            <div className="flex justify-between">
                                              <div className="text-sm text-static-dark">Advanced Strategic Planning</div>
                                              <Badge className="bg-static-dark">SCHEDULED</Badge>
                                            </div>
                                            <p className="text-static-dark text-xs mt-1">High-level mission planning and strategic operation design certification.</p>
                                            <div className="mt-2 flex items-center space-x-1 text-xs">
                                              <span className="text-static-dark">Starts: January 2026</span>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </TabsContent>
                                  </Tabs>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  
                  {/* Missions Tab */}
                  <TabsContent value="missions" className="p-4 m-0 max-h-[calc(100vh-170px)] overflow-y-auto">
                    <div className="flex justify-between items-center mb-4 sticky top-0 bg-obsidian z-10 py-2">
                      <h3 className="text-phosphor text-sm font-mono flex items-center">
                        <Folder className="h-4 w-4 mr-2" /> AGENT ASSIGNMENTS & OPERATIONS
                      </h3>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs border-phosphor text-phosphor hover:bg-phosphor/10"
                        onClick={() => setIsAssignMissionOpen(true)}
                      >
                        <PlusCircle className="h-3.5 w-3.5 mr-1" /> New Assignment
                      </Button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {isObjectivesLoading ? (
                        <div className="col-span-full flex justify-center items-center h-20">
                          <div className="w-6 h-6 border-2 border-phosphor border-t-transparent rounded-full animate-spin"></div>
                        </div>
                      ) : (
                        objectives.filter(obj => obj.assignedTo === selectedMember.username).length > 0 ? (
                          objectives
                            .filter(obj => obj.assignedTo === selectedMember.username)
                            .map(objective => (
                              <div 
                                key={objective.id}
                                className="bg-obsidian-dark/80 border border-obsidian-light/20 p-4 rounded-sm hover:border-phosphor/30 transition-colors cursor-pointer"
                                onClick={() => setSelectedObjective(objective)}
                              >
                                <div className="flex justify-between items-start">
                                  <h4 className="text-phosphor font-mono text-sm">{objective.description.split(' ').slice(0, 4).join(' ')}</h4>
                                  <Badge
                                    className={
                                      objective.priority === "high" ? "bg-red-500" :
                                      objective.priority === "medium" ? "bg-amber-500" :
                                      "bg-blue-500"
                                    }
                                  >
                                    {objective.priority}
                                  </Badge>
                                </div>
                                
                                <p className="text-static-dark text-xs mt-2">{objective.description}</p>
                                
                                <div className="mt-3">
                                  <div className="text-xs text-static-dark flex items-center justify-between mb-1">
                                    <span>PROGRESS:</span>
                                    <span className="text-static">{objective.progress}%</span>
                                  </div>
                                  <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm">
                                    <div 
                                      className={
                                        objective.progress >= 75 ? "h-full bg-green-500" :
                                        objective.progress >= 50 ? "h-full bg-amber" :
                                        "h-full bg-phosphor"
                                      }
                                      style={{ width: `${objective.progress}%` }}
                                    ></div>
                                  </div>
                                </div>
                              </div>
                            ))
                        ) : (
                          <div className="col-span-full bg-obsidian-dark/80 border border-obsidian-light/20 p-6 rounded-sm text-center">
                            <div className="text-static-dark text-sm mb-3">NO ACTIVE ASSIGNMENTS</div>
                            <Button
                              variant="outline"
                              className="border-phosphor text-phosphor hover:bg-phosphor/10"
                              onClick={() => setIsAssignMissionOpen(true)}
                            >
                              <PlusCircle className="h-4 w-4 mr-2" /> Assign New Mission
                            </Button>
                          </div>
                        )
                      )}
                    </div>
                  </TabsContent>
                  
                  {/* Metrics Tab */}
                  <TabsContent value="metrics" className="p-4 m-0 max-h-[calc(100vh-170px)] overflow-y-auto">
                    <div className="bg-obsidian-dark/80 border border-obsidian-light/20 p-4 rounded-sm">
                      <h3 className="text-phosphor text-sm font-mono flex items-center mb-4">
                        <BarChart3 className="h-4 w-4 mr-2" /> PERFORMANCE METRICS
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-obsidian p-3 rounded-sm border border-obsidian-light/10">
                          <div className="text-xs text-static-dark mb-1">MISSIONS COMPLETED</div>
                          <div className="text-2xl text-phosphor font-mono">
                            {selectedMember.fieldExperience ? Math.floor(selectedMember.fieldExperience * 3) : 7}
                          </div>
                          <div className="text-xs text-static-dark mt-2">
                            <span className="text-phosphor">+2</span> this month
                          </div>
                        </div>
                        
                        <div className="bg-obsidian p-3 rounded-sm border border-obsidian-light/10">
                          <div className="text-xs text-static-dark mb-1">SUCCESS RATE</div>
                          <div className="text-2xl text-amber font-mono">
                            {selectedMember.fieldExperience ? Math.min(95, 75 + selectedMember.fieldExperience) : 92}%
                          </div>
                          <div className="text-xs text-static-dark mt-2">
                            <span className="text-phosphor">+3%</span> since last evaluation
                          </div>
                        </div>
                        
                        <div className="bg-obsidian p-3 rounded-sm border border-obsidian-light/10">
                          <div className="text-xs text-static-dark mb-1">CLEARANCE LEVEL</div>
                          <div className="text-2xl text-phosphor font-mono">
                            {selectedMember.clearanceLevel?.replace('LEVEL_', '') || '1'}
                          </div>
                          <div className="text-xs text-static-dark mt-2">
                            Next review in <span className="text-phosphor">14</span> days
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-6">
                        <h4 className="text-xs text-static-dark font-mono mb-2">MISSION SUCCESS HISTORY</h4>
                        <div className="flex items-center space-x-1">
                          {Array.from({ length: 12 }).map((_, i) => (
                            <div 
                              key={i}
                              className={`h-6 w-full ${i % 3 === 0 ? 'bg-amber' : i % 4 === 0 ? 'bg-static-dark/50' : 'bg-phosphor'}`}
                              style={{
                                height: `${Math.max(10, Math.floor(Math.random() * 35))}px`
                              }}
                            ></div>
                          ))}
                        </div>
                        <div className="flex justify-between mt-1">
                          <span className="text-xs text-static-dark">JAN</span>
                          <span className="text-xs text-static-dark">DEC</span>
                        </div>
                      </div>
                      
                      <Separator className="my-6 border-obsidian-light/20" />
                      
                      <div>
                        <h4 className="text-xs text-static-dark font-mono mb-3">SKILL ASSESSMENT</h4>
                        <div className="space-y-3">
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-static">Field Operations</span>
                              <span className="text-phosphor">
                                {selectedMember.role === 'Operator' ? '92' : '75'}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm">
                              <div 
                                className="h-full bg-phosphor"
                                style={{ width: selectedMember.role === 'Operator' ? '92%' : '75%' }}
                              ></div>
                            </div>
                          </div>
                          
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-static">Intelligence Analysis</span>
                              <span className="text-phosphor">
                                {selectedMember.role === 'Analyst' ? '94' : '68'}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm">
                              <div 
                                className="h-full bg-amber"
                                style={{ width: selectedMember.role === 'Analyst' ? '94%' : '68%' }}
                              ></div>
                            </div>
                          </div>
                          
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-static">Command Protocols</span>
                              <span className="text-phosphor">
                                {selectedMember.role === 'Administrator' ? '97' : '60'}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-obsidian-light overflow-hidden rounded-sm">
                              <div 
                                className="h-full bg-danger"
                                style={{ width: selectedMember.role === 'Administrator' ? '97%' : '60%' }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  
                  {/* Communications Tab */}
                  <TabsContent value="communications" className="p-4 m-0 max-h-[calc(100vh-170px)] overflow-y-auto">
                    <div className="bg-obsidian-dark/80 border border-obsidian-light/20 p-4 rounded-sm">
                      <h3 className="text-phosphor text-sm font-mono flex items-center mb-4 sticky top-0 bg-obsidian-dark z-10 py-2">
                        <Send className="h-4 w-4 mr-2" /> SECURE COMMUNICATIONS CHANNEL
                      </h3>
                      
                      <div className="border border-obsidian-light/20 rounded-sm bg-obsidian min-h-[calc(100vh-480px)] flex flex-col">
                        <div className="bg-obsidian-dark/90 p-2 flex items-center border-b border-obsidian-light/20 sticky top-14 z-10">
                          <div className="w-2 h-2 rounded-full bg-phosphor animate-pulse mr-2"></div>
                          <div className="text-xs text-static-dark font-mono">
                            ENCRYPTED CHANNEL - <span className="text-phosphor">CLEARANCE {selectedMember.clearanceLevel?.replace('LEVEL_', '') || '1'}</span>
                          </div>
                        </div>
                        
                        <div className="flex-1 p-3 overflow-y-auto">
                          <div className="space-y-3">
                            <div className="flex items-start">
                              <div className="w-8 h-8 rounded-full bg-obsidian-light flex items-center justify-center mr-2 mt-1">
                                <span className="text-phosphor text-xs">AD</span>
                              </div>
                              <div className="bg-obsidian-light/30 p-2 rounded-sm max-w-[80%]">
                                <div className="text-xs text-static-dark mb-1">Command - 4:32 PM</div>
                                <p className="text-xs text-static">Status report requested for Operation Nightfall.</p>
                              </div>
                            </div>
                            
                            <div className="flex items-start justify-end">
                              <div className="bg-phosphor/10 p-2 rounded-sm max-w-[80%]">
                                <div className="text-xs text-static-dark mb-1">{selectedMember.username} - 4:35 PM</div>
                                <p className="text-xs text-phosphor">Phase 1 complete. Proceeding to extraction point.</p>
                              </div>
                              <div className="w-8 h-8 rounded-full bg-obsidian-light flex items-center justify-center ml-2 mt-1">
                                <span className={`text-${selectedMember.color} text-xs`}>{selectedMember.initials}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-start">
                              <div className="w-8 h-8 rounded-full bg-obsidian-light flex items-center justify-center mr-2 mt-1">
                                <span className="text-phosphor text-xs">AD</span>
                              </div>
                              <div className="bg-obsidian-light/30 p-2 rounded-sm max-w-[80%]">
                                <div className="text-xs text-static-dark mb-1">Command - 4:40 PM</div>
                                <p className="text-xs text-static">Acknowledged. Extraction team standing by at coordinates.</p>
                              </div>
                            </div>
                            
                            <div className="flex items-start justify-end">
                              <div className="bg-phosphor/10 p-2 rounded-sm max-w-[80%]">
                                <div className="text-xs text-static-dark mb-1">{selectedMember.username} - 4:45 PM</div>
                                <p className="text-xs text-phosphor">Package secured. Moving to rendezvous point Delta.</p>
                              </div>
                              <div className="w-8 h-8 rounded-full bg-obsidian-light flex items-center justify-center ml-2 mt-1">
                                <span className={`text-${selectedMember.color} text-xs`}>{selectedMember.initials}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-start">
                              <div className="w-8 h-8 rounded-full bg-obsidian-light flex items-center justify-center mr-2 mt-1">
                                <span className="text-phosphor text-xs">AD</span>
                              </div>
                              <div className="bg-obsidian-light/30 p-2 rounded-sm max-w-[80%]">
                                <div className="text-xs text-static-dark mb-1">Command - 4:47 PM</div>
                                <p className="text-xs text-static">Delta compromised. Divert to alternate extraction point Echo. Security team dispatched to your location.</p>
                              </div>
                            </div>
                            
                            <div className="flex items-start justify-end">
                              <div className="bg-amber/10 p-2 rounded-sm max-w-[80%]">
                                <div className="text-xs text-static-dark mb-1">{selectedMember.username} - 4:50 PM</div>
                                <p className="text-xs text-amber">Understood. Changing route to Echo. Detecting hostile activity in vicinity.</p>
                              </div>
                              <div className="w-8 h-8 rounded-full bg-obsidian-light flex items-center justify-center ml-2 mt-1">
                                <span className={`text-${selectedMember.color} text-xs`}>{selectedMember.initials}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-start">
                              <div className="w-8 h-8 rounded-full bg-obsidian-light flex items-center justify-center mr-2 mt-1">
                                <span className="text-phosphor text-xs">AD</span>
                              </div>
                              <div className="bg-obsidian-light/30 p-2 rounded-sm max-w-[80%]">
                                <div className="text-xs text-static-dark mb-1">Command - 4:55 PM</div>
                                <p className="text-xs text-static">Stay in cover. Support team ETA 3 minutes to your position.</p>
                              </div>
                            </div>
                            
                            <div className="flex items-start justify-end">
                              <div className="bg-danger/10 p-2 rounded-sm max-w-[80%]">
                                <div className="text-xs text-static-dark mb-1">{selectedMember.username} - 5:01 PM</div>
                                <p className="text-xs text-danger">Contact made with support team. Proceeding to extraction. Mission success.</p>
                              </div>
                              <div className="w-8 h-8 rounded-full bg-obsidian-light flex items-center justify-center ml-2 mt-1">
                                <span className={`text-${selectedMember.color} text-xs`}>{selectedMember.initials}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="p-3 border-t border-obsidian-light/20 sticky bottom-0 bg-obsidian">
                          <div className="flex">
                            <Input
                              placeholder="Type a secure message..."
                              className="flex-1 bg-obsidian-light/30 border-phosphor/30 text-static text-sm"
                            />
                            <Button className="ml-2 bg-phosphor text-black hover:bg-phosphor/90">
                              <Send className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="mt-2 flex items-center text-xs text-static-dark">
                            <Lock className="h-3 w-3 mr-1" /> End-to-end encrypted
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            ) : (
              <div className="bg-obsidian-light/20 rounded-sm border border-obsidian-light/30 overflow-hidden h-[calc(100vh-240px)] flex flex-col items-center justify-center">
                <div className="text-center max-w-md p-6">
                  <VoynichGlyph symbol="⟁" color="static" size="lg" />
                  <h3 className="text-static mt-4 font-mono">SELECT AN AGENT TO ACCESS COMMAND INTERFACE</h3>
                  <p className="text-static-dark mt-2 text-sm">Choose an agent from the roster to view details and manage operations</p>
                  
                  <Button
                    variant="outline"
                    className="mt-6 border-phosphor text-phosphor hover:bg-phosphor/10"
                    onClick={() => setIsAddDialogOpen(true)}
                  >
                    <UserPlus className="h-4 w-4 mr-2" /> Register New Agent
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Edit Team Member Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-obsidian border-phosphor max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-phosphor flex items-center">
              <Edit className="h-5 w-5 mr-2" /> 
              <span>Edit Agent Profile</span>
            </DialogTitle>
            <DialogDescription className="text-static">
              Update agent information and security clearance
            </DialogDescription>
          </DialogHeader>
          
          {selectedMember && (
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={editForm.control}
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
                            {roleOptions.map(role => (
                              <SelectItem key={role.value} value={role.value} className={`text-${role.color}`}>
                                {role.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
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
                        <FormLabel className="text-static">Interface Color</FormLabel>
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
                            <SelectItem value="offline" className="text-static-dark">Offline</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <Separator className="border-phosphor/20" />
                
                <div className="grid grid-cols-2 gap-4">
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
                  
                  <FormField
                    control={editForm.control}
                    name="clearanceLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Clearance Level</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                              <SelectValue placeholder="Select clearance" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="bg-obsidian border-phosphor">
                            {clearanceLevels.map(level => (
                              <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={editForm.control}
                    name="specialization"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Specialization</FormLabel>
                        <FormControl>
                          <Input 
                            className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                            placeholder="e.g. Cryptography, Covert Ops" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={editForm.control}
                    name="fieldExperience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Field Experience (Years)</FormLabel>
                        <FormControl>
                          <Input 
                            className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                            placeholder="e.g. 5" 
                            type="number"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={editForm.control}
                  name="activeDeployment"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between p-3 border border-phosphor/20 rounded-sm">
                      <div className="space-y-0.5">
                        <FormLabel className="text-phosphor">Active Field Deployment</FormLabel>
                        <FormDescription className="text-static-dark text-xs">
                          Agent is currently deployed in the field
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
                
                <DialogFooter className="gap-2 sm:gap-0">
                  <Button
                    type="button"
                    variant="outline"
                    className="border-static-dark text-static-dark"
                    onClick={() => setIsEditDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-phosphor hover:bg-phosphor/90 text-black" 
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <AlertDialogContent className="bg-obsidian border-danger">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-danger flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2" /> Remove Agent From System
            </AlertDialogTitle>
            <AlertDialogDescription className="text-static">
              This action will permanently remove {selectedMember?.username} from the system. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel className="bg-obsidian-dark border-static-dark text-static-dark">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              className="bg-danger hover:bg-danger/90"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Removal
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Assign Mission Dialog */}
      <Dialog open={isAssignMissionOpen} onOpenChange={setIsAssignMissionOpen}>
        <DialogContent className="bg-obsidian border-phosphor max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-phosphor flex items-center">
              <Folder className="h-5 w-5 mr-2" /> 
              <span>Assign New Mission</span>
            </DialogTitle>
            <DialogDescription className="text-static">
              Create a new mission assignment for {selectedMember?.username}
            </DialogDescription>
          </DialogHeader>
          
          {selectedMember && (
            <Form {...missionForm}>
              <form onSubmit={missionForm.handleSubmit(handleAssignMission)} className="space-y-5">
                <FormField
                  control={missionForm.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Mission Title</FormLabel>
                      <FormControl>
                        <Input 
                          className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                          placeholder="Enter mission title" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={missionForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Mission Details</FormLabel>
                      <FormControl>
                        <Textarea 
                          className="bg-obsidian-light border-phosphor/50 text-phosphor min-h-[120px]" 
                          placeholder="Enter detailed mission description and objectives" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={missionForm.control}
                    name="priority"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Priority Level</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                              <SelectValue placeholder="Select priority" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="bg-obsidian border-phosphor">
                            {priorityOptions.map(priority => (
                              <SelectItem key={priority.value} value={priority.value}>
                                {priority.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={missionForm.control}
                    name="securityLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-static">Security Classification</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-obsidian-light border-phosphor/50 text-phosphor">
                              <SelectValue placeholder="Select security level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="bg-obsidian border-phosphor">
                            {clearanceLevels.map(level => (
                              <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={missionForm.control}
                  name="deadline"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-static">Mission Deadline (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          className="bg-obsidian-light border-phosphor/50 text-phosphor" 
                          type="date"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <DialogFooter className="gap-2 sm:gap-0">
                  <Button
                    type="button"
                    variant="outline"
                    className="border-static-dark text-static-dark"
                    onClick={() => setIsAssignMissionOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-phosphor hover:bg-phosphor/90 text-black" 
                    disabled={assignMissionMutation.isPending}
                  >
                    {assignMissionMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Assign Mission
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default TeamManagement;