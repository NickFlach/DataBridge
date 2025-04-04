import React, { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TeamMember, User } from "@/types";
import { LockIcon, EditIcon, SaveIcon, XIcon } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface TeamMemberWithUser extends TeamMember {
  user?: User;
  accessCode?: string;
}

const AccessCodeManager: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [newAccessCode, setNewAccessCode] = useState("");

  // Only show this component to admins
  if (user?.role !== "Administrator") {
    return null;
  }

  // Query to get all team members
  const { data: teamMembers = [], isLoading, error } = useQuery<TeamMember[]>({
    queryKey: ["/api/team"],
    retry: false,
  });

  // Query to get all users (for access codes)
  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
    retry: false,
  });

  // Combine team members with their users for display
  const teamMembersWithUsers: TeamMemberWithUser[] = teamMembers.map(
    (member: TeamMember) => {
      const userMatch = users.find((u: User) => u.id === member.userId);
      return {
        ...member,
        user: userMatch,
        accessCode: userMatch?.accessCode || "******", // Mask actual access codes for security
      };
    }
  );

  // Mutation to update a team member's access code
  const updateAccessCodeMutation = useMutation({
    mutationFn: async ({
      teamMemberId,
      accessCode,
    }: {
      teamMemberId: number;
      accessCode: string;
    }) => {
      return apiRequest(
        "PATCH",
        `/api/team/${teamMemberId}`, 
        { accessCode }
      );
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/team"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      
      toast({
        title: "Access code updated",
        description: "The team member's access code has been updated successfully.",
      });
      
      // Reset state
      setEditingMemberId(null);
      setNewAccessCode("");
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: "Failed to update access code. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEditClick = (memberId: number) => {
    setEditingMemberId(memberId);
    setNewAccessCode("");
  };

  const handleSaveClick = (memberId: number) => {
    if (!newAccessCode) {
      toast({
        title: "Validation error",
        description: "Please enter a new access code.",
        variant: "destructive",
      });
      return;
    }

    updateAccessCodeMutation.mutate({
      teamMemberId: memberId,
      accessCode: newAccessCode,
    });
  };

  const handleCancelClick = () => {
    setEditingMemberId(null);
    setNewAccessCode("");
  };

  return (
    <>
      <Button
        variant="outline"
        className="bg-obsidian-light border-phosphor text-phosphor hover:bg-phosphor hover:bg-opacity-10"
        onClick={() => setIsDialogOpen(true)}
      >
        <LockIcon className="mr-2 h-4 w-4" />
        Manage Access Codes
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] bg-obsidian-light border-phosphor">
          <DialogHeader>
            <DialogTitle className="text-phosphor">Manage Access Codes</DialogTitle>
            <DialogDescription className="text-static-dark">
              Control team members' access codes for authentication.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-auto max-h-[400px]">
            <Table>
              <TableCaption className="text-static-dark">List of all team members and their access codes</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-static">ID</TableHead>
                  <TableHead className="text-static">Username</TableHead>
                  <TableHead className="text-static">Codename</TableHead>
                  <TableHead className="text-static">Access Code</TableHead>
                  <TableHead className="text-static">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamMembersWithUsers.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="text-phosphor">{member.id}</TableCell>
                    <TableCell className="text-phosphor">{member.user?.username || "Unknown"}</TableCell>
                    <TableCell className="text-phosphor">{member.codeName || "None"}</TableCell>
                    <TableCell className="text-phosphor">
                      {editingMemberId === member.id ? (
                        <Input
                          type="text"
                          placeholder="New access code"
                          value={newAccessCode}
                          onChange={(e) => setNewAccessCode(e.target.value)}
                          className="w-32 bg-obsidian border-static-dark text-phosphor"
                        />
                      ) : (
                        "••••••••"
                      )}
                    </TableCell>
                    <TableCell>
                      {editingMemberId === member.id ? (
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-static-dark"
                            onClick={() => handleSaveClick(member.id)}
                            disabled={updateAccessCodeMutation.isPending}
                          >
                            <SaveIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-danger"
                            onClick={handleCancelClick}
                          >
                            <XIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-static-dark"
                          onClick={() => handleEditClick(member.id)}
                        >
                          <EditIcon className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="bg-obsidian border-static-dark text-static-dark hover:bg-static-dark hover:bg-opacity-10"
              onClick={() => setIsDialogOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AccessCodeManager;