"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

interface Member {
  id: string;
  name: string | null;
  email: string;
  role: string;
}

interface EditRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: Member;
  onUpdateRole: (memberId: string, role: string) => Promise<boolean>;
}

export function EditRoleDialog({
  open,
  onOpenChange,
  member,
  onUpdateRole,
}: EditRoleDialogProps) {
  const t = useTranslations("Members");
  const [role, setRole] = useState(member.role);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (role === member.role) {
      onOpenChange(false);
      return;
    }
    setIsSaving(true);
    const success = await onUpdateRole(member.id, role);
    setIsSaving(false);
    if (success) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("editRole")}</DialogTitle>
          <DialogDescription>
            {t("editRoleDescription", {
              name: member.name ?? member.email,
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label>{t("role")}</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CAREGIVER">{t("roleCuidador")}</SelectItem>
              <SelectItem value="VIEWER">{t("roleObservador")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            {t("cancel")}
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
