"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, MoreHorizontal, Pencil, Trash2, Users, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { AddMemberDialog } from "./add-member-dialog";
import { EditRoleDialog } from "./edit-role-dialog";

interface Member {
  id: string;
  userId: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
  createdAt: string;
}

interface MemberListProps {
  patientId: string;
  members: Member[];
  isLoading: boolean;
  isOwner: boolean;
  canAdd: boolean;
  memberCount: number;
  maxMembers: number;
  onAddMember: (email: string, role: string) => Promise<unknown>;
  onUpdateRole: (memberId: string, role: string) => Promise<boolean>;
  onRemoveMember: (memberId: string) => Promise<boolean>;
}

const roleBadgeVariant: Record<string, "default" | "secondary" | "outline"> = {
  OWNER: "default",
  CAREGIVER: "secondary",
  VIEWER: "outline",
};

const roleLabels: Record<string, string> = {
  OWNER: "Propietario",
  CAREGIVER: "Cuidador",
  VIEWER: "Observador",
};

function getInitials(name: string | null, email: string): string {
  if (name) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }
  return (email[0] ?? "?").toUpperCase();
}

export function MemberList({
  patientId,
  members,
  isLoading,
  isOwner,
  canAdd,
  memberCount,
  maxMembers,
  onAddMember,
  onUpdateRole,
  onRemoveMember,
}: MemberListProps) {
  const t = useTranslations("Members");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editMember, setEditMember] = useState<Member | null>(null);
  const [removeMemberId, setRemoveMemberId] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleRemove = async () => {
    if (!removeMemberId) return;
    setIsRemoving(true);
    await onRemoveMember(removeMemberId);
    setIsRemoving(false);
    setRemoveMemberId(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t("title")}</CardTitle>
              <CardDescription>
                {t("memberCount", { current: memberCount, max: maxMembers })}
              </CardDescription>
            </div>
            {isOwner && (
              <Button onClick={() => setShowAddDialog(true)} disabled={!canAdd}>
                <Plus className="mr-2 h-4 w-4" />
                {t("addMember")}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Users className="h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-sm text-muted-foreground">
                {t("noMembers")}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("member")}</TableHead>
                  <TableHead>{t("role")}</TableHead>
                  <TableHead>{t("addedDate")}</TableHead>
                  {isOwner && (
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={member.image ?? undefined} />
                          <AvatarFallback className="text-xs">
                            {getInitials(member.name, member.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">
                            {member.name ?? member.email}
                          </p>
                          {member.name && (
                            <p className="text-xs text-muted-foreground">
                              {member.email}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={roleBadgeVariant[member.role] ?? "outline"}>
                        {roleLabels[member.role] ?? member.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(member.createdAt), "d MMM yyyy", {
                        locale: es,
                      })}
                    </TableCell>
                    {isOwner && (
                      <TableCell className="text-right">
                        {member.role !== "OWNER" ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => setEditMember(member)}
                              >
                                <Pencil className="mr-2 h-4 w-4" />
                                {t("editRole")}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setRemoveMemberId(member.id)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                {t("removeMember")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Member Dialog */}
      <AddMemberDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        patientId={patientId}
        canAdd={canAdd}
        memberCount={memberCount}
        maxMembers={maxMembers}
        onAddMember={onAddMember}
      />

      {/* Edit Role Dialog */}
      {editMember && (
        <EditRoleDialog
          open={!!editMember}
          onOpenChange={(open) => {
            if (!open) setEditMember(null);
          }}
          member={editMember}
          onUpdateRole={onUpdateRole}
        />
      )}

      {/* Remove Confirmation */}
      <AlertDialog
        open={!!removeMemberId}
        onOpenChange={() => setRemoveMemberId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("removeConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("removeConfirmDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemoving}>
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemove}
              disabled={isRemoving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isRemoving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
