"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

interface Member {
  id: string;
  userId: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
  createdAt: string;
  status?: "active" | "invited";
}

interface MemberLimits {
  canAdd: boolean;
  currentCount: number;
  maxMembers: number;
}

export function useMembers(patientId: string) {
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [limits, setLimits] = useState<MemberLimits>({
    canAdd: true,
    currentCount: 0,
    maxMembers: 10,
  });

  const isOwner = members.some(
    (m) => m.role === "OWNER"
  );

  const fetchMembers = useCallback(async () => {
    if (!patientId) return;
    try {
      const response = await fetch(`/api/patients/${patientId}/members`);
      if (response.ok) {
        const data = await response.json();
        setMembers(data.members ?? []);
        setLimits({
          canAdd: (data.members?.length ?? 0) < 10,
          currentCount: data.members?.length ?? 0,
          maxMembers: 10,
        });
      }
    } catch (error) {
      console.error("Failed to fetch members:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const addMember = useCallback(
    async (email: string, role: string) => {
      try {
        const response = await fetch(`/api/patients/${patientId}/members`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, role }),
        });

        if (response.ok) {
          const newMember = await response.json();
          if (newMember.status === "invited") {
            toast.success(`Invitación enviada a ${email}`);
          } else {
            toast.success("Miembro agregado exitosamente");
          }
          await fetchMembers();
          return newMember;
        } else {
          const error = await response.json();
          toast.error(error.error ?? "Error al agregar miembro");
          return null;
        }
      } catch {
        toast.error("Error al agregar miembro");
        return null;
      }
    },
    [patientId, fetchMembers]
  );

  const updateRole = useCallback(
    async (memberId: string, role: string) => {
      try {
        const response = await fetch(
          `/api/patients/${patientId}/members/${memberId}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role }),
          }
        );

        if (response.ok) {
          toast.success("Rol actualizado exitosamente");
          await fetchMembers();
          return true;
        } else {
          const error = await response.json();
          toast.error(error.error ?? "Error al actualizar rol");
          return false;
        }
      } catch {
        toast.error("Error al actualizar rol");
        return false;
      }
    },
    [patientId, fetchMembers]
  );

  const removeMember = useCallback(
    async (memberId: string) => {
      try {
        const response = await fetch(
          `/api/patients/${patientId}/members/${memberId}`,
          { method: "DELETE" }
        );

        if (response.ok) {
          toast.success("Miembro eliminado exitosamente");
          await fetchMembers();
          return true;
        } else {
          const error = await response.json();
          toast.error(error.error ?? "Error al eliminar miembro");
          return false;
        }
      } catch {
        toast.error("Error al eliminar miembro");
        return false;
      }
    },
    [patientId, fetchMembers]
  );

  return {
    members,
    isLoading,
    canAdd: limits.canAdd,
    memberCount: limits.currentCount,
    maxMembers: limits.maxMembers,
    isOwner,
    addMember,
    updateRole,
    removeMember,
    refreshMembers: fetchMembers,
  };
}
