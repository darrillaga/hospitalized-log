"use client";

import { useState, useEffect, useCallback } from "react";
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
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, UserPlus } from "lucide-react";
import { UpgradePrompt } from "@/components/ui/upgrade-prompt";

interface SearchUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}

interface AddMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  canAdd: boolean;
  memberCount: number;
  maxMembers: number;
  onAddMember: (email: string, role: string) => Promise<unknown>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AddMemberDialog({
  open,
  onOpenChange,
  patientId,
  canAdd,
  memberCount,
  maxMembers,
  onAddMember,
}: AddMemberDialogProps) {
  const t = useTranslations("Members");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("CAREGIVER");
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);

  const isValidEmail = EMAIL_REGEX.test(query);

  const searchUsers = useCallback(
    async (q: string) => {
      if (!q || q.length < 1) {
        setUsers([]);
        return;
      }
      setIsSearching(true);
      try {
        const response = await fetch(
          `/api/users/search?q=${encodeURIComponent(q)}&patientId=${patientId}`
        );
        if (response.ok) {
          const data = await response.json();
          setUsers(data.users ?? []);
        }
      } catch {
        // Ignore search errors
      } finally {
        setIsSearching(false);
      }
    },
    [patientId]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, searchUsers]);

  // Reset state when dialog opens/closes
  useEffect(() => {
    if (!open) {
      setQuery("");
      setRole("CAREGIVER");
      setUsers([]);
    }
  }, [open]);

  const handleSelect = async (email: string) => {
    if (!canAdd) {
      setShowUpgrade(true);
      return;
    }
    setIsAdding(true);
    const result = await onAddMember(email, role);
    setIsAdding(false);
    if (result) {
      onOpenChange(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("addMember")}</DialogTitle>
            <DialogDescription>
              {t("addMemberDescription")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Role select */}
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

            {/* Search / Invite */}
            <div className="space-y-2">
              <Label>{t("searchLabel")}</Label>
              <Command className="rounded-lg border" shouldFilter={false}>
                <CommandInput
                  placeholder={t("searchPlaceholder")}
                  value={query}
                  onValueChange={setQuery}
                  disabled={isAdding}
                />
                <CommandList>
                  {query.length > 0 && !isSearching && users.length === 0 && !isValidEmail && (
                    <CommandEmpty>{t("noResults")}</CommandEmpty>
                  )}
                  {/* Invite by email option */}
                  {query.length > 0 && (
                    <CommandGroup heading={t("invite")}>
                      <CommandItem
                        disabled={!isValidEmail || isAdding}
                        onSelect={() => handleSelect(query.toLowerCase())}
                        className="gap-2"
                      >
                        <Mail className="h-4 w-4" />
                        <span>
                          {t("inviteEmail", { email: query })}
                        </span>
                        {isAdding && (
                          <Loader2 className="ml-auto h-4 w-4 animate-spin" />
                        )}
                      </CommandItem>
                    </CommandGroup>
                  )}
                  {/* Search results */}
                  {users.length > 0 && (
                    <CommandGroup heading={t("existingUsers")}>
                      {users.map((user) => (
                        <CommandItem
                          key={user.id}
                          onSelect={() => handleSelect(user.email)}
                          disabled={isAdding}
                          className="gap-2"
                        >
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={user.image ?? undefined} />
                            <AvatarFallback className="text-xs">
                              {(user.name?.[0] ?? user.email[0] ?? "?").toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="text-sm">
                              {user.name ?? user.email}
                            </span>
                            {user.name && (
                              <span className="text-xs text-muted-foreground">
                                {user.email}
                              </span>
                            )}
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                  {isSearching && (
                    <div className="flex justify-center py-4">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  )}
                </CommandList>
              </Command>
            </div>

            {/* Member count */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <UserPlus className="h-4 w-4" />
              <span>
                {t("memberCount", { current: memberCount, max: maxMembers })}
              </span>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isAdding}
            >
              {t("cancel")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UpgradePrompt
        open={showUpgrade}
        onOpenChange={setShowUpgrade}
        feature={t("memberLimitFeature")}
        featureDescription={t("memberLimitDescription")}
      />
    </>
  );
}
