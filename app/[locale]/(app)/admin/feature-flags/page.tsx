"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Crown, Loader2, Settings, Search, Save } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { isAdmin } from "@/lib/admin";

interface UserWithFlags {
  id: string;
  email: string;
  name: string | null;
  featureFlags: {
    id: string;
    isPremium: boolean;
    premiumUntil: string | null;
    maxPatients: number;
    aiChat: boolean;
    aiAutoExtract: boolean;
    aiRecap: boolean;
    whatsappNotifications: boolean;
    multiPatient: boolean;
    unlimitedMembers: boolean;
    aiMedicationAnalysis: boolean;
  } | null;
}

interface EditingFlags {
  userId: string;
  isPremium: boolean;
  premiumUntil: string;
  maxPatients: number;
  aiChat: boolean;
  aiAutoExtract: boolean;
  aiRecap: boolean;
  whatsappNotifications: boolean;
  multiPatient: boolean;
  unlimitedMembers: boolean;
  aiMedicationAnalysis: boolean;
}

export default function AdminFeatureFlagsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  const [users, setUsers] = useState<UserWithFlags[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<UserWithFlags | null>(null);
  const [editingFlags, setEditingFlags] = useState<EditingFlags | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Check if user is admin
  useEffect(() => {
    if (status === "loading") return;

    if (!session?.user?.email || !isAdmin(session.user.email)) {
      router.push(`/${locale}/dashboard`);
    }
  }, [session, status, router, locale]);

  const fetchUsers = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/feature-flags");
      if (response.ok) {
        const data = await response.json();
        setUsers(data.users ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user?.email && isAdmin(session.user.email)) {
      fetchUsers();
    }
  }, [session, fetchUsers]);

  const handleEditUser = (user: UserWithFlags) => {
    setEditingUser(user);
    const flags = user.featureFlags;
    setEditingFlags({
      userId: user.id,
      isPremium: flags?.isPremium ?? false,
      premiumUntil: flags?.premiumUntil
        ? format(new Date(flags.premiumUntil), "yyyy-MM-dd")
        : "",
      maxPatients: flags?.maxPatients ?? 1,
      aiChat: flags?.aiChat ?? false,
      aiAutoExtract: flags?.aiAutoExtract ?? false,
      aiRecap: flags?.aiRecap ?? false,
      whatsappNotifications: flags?.whatsappNotifications ?? false,
      multiPatient: flags?.multiPatient ?? false,
      unlimitedMembers: flags?.unlimitedMembers ?? false,
      aiMedicationAnalysis: flags?.aiMedicationAnalysis ?? false,
    });
  };

  const handleSave = async () => {
    if (!editingFlags || !editingUser) return;

    setIsSaving(true);
    try {
      const response = await fetch("/api/admin/feature-flags", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: editingFlags.userId,
          isPremium: editingFlags.isPremium,
          premiumUntil: editingFlags.premiumUntil
            ? new Date(editingFlags.premiumUntil).toISOString()
            : null,
          maxPatients: editingFlags.maxPatients,
          aiChat: editingFlags.aiChat,
          aiAutoExtract: editingFlags.aiAutoExtract,
          aiRecap: editingFlags.aiRecap,
          whatsappNotifications: editingFlags.whatsappNotifications,
          multiPatient: editingFlags.multiPatient,
          unlimitedMembers: editingFlags.unlimitedMembers,
          aiMedicationAnalysis: editingFlags.aiMedicationAnalysis,
        }),
      });

      if (response.ok) {
        const updatedFlags = await response.json();
        setUsers((prev) =>
          prev.map((u) =>
            u.id === editingUser.id ? { ...u, featureFlags: updatedFlags } : u
          )
        );
        setEditingUser(null);
        setEditingFlags(null);
        toast.success("Configuracion guardada");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al guardar");
      }
    } catch {
      toast.error("Error al guardar");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.name?.toLowerCase().includes(search.toLowerCase())
  );

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!session?.user?.email || !isAdmin(session.user.email)) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Settings className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Feature Flags</h1>
          <p className="text-muted-foreground">
            Gestiona las funciones premium de cada usuario
          </p>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por email o nombre..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Users List */}
      <Card>
        <CardHeader>
          <CardTitle>Usuarios</CardTitle>
          <CardDescription>
            {filteredUsers.length} usuario{filteredUsers.length !== 1 ? "s" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Settings className="h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-sm text-muted-foreground">
                No se encontraron usuarios
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Funciones Activas</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{user.name ?? "Sin nombre"}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.featureFlags?.isPremium ? (
                        <Badge className="bg-gradient-to-r from-yellow-400 to-orange-500">
                          <Crown className="mr-1 h-3 w-3" />
                          Premium
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Gratis</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.featureFlags?.aiChat && (
                          <Badge variant="outline" className="text-xs">
                            IA Chat
                          </Badge>
                        )}
                        {user.featureFlags?.aiRecap && (
                          <Badge variant="outline" className="text-xs">
                            Resumen
                          </Badge>
                        )}
                        {user.featureFlags?.whatsappNotifications && (
                          <Badge variant="outline" className="text-xs">
                            WhatsApp
                          </Badge>
                        )}
                        {user.featureFlags?.multiPatient && (
                          <Badge variant="outline" className="text-xs">
                            Multi-paciente
                          </Badge>
                        )}
                        {user.featureFlags?.aiMedicationAnalysis && (
                          <Badge variant="outline" className="text-xs">
                            IA Medicamentos
                          </Badge>
                        )}
                        {!user.featureFlags && (
                          <span className="text-xs text-muted-foreground">
                            Sin configurar
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditUser(user)}
                      >
                        Configurar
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
      <Dialog
        open={!!editingUser}
        onOpenChange={() => {
          setEditingUser(null);
          setEditingFlags(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configurar Feature Flags</DialogTitle>
            <DialogDescription>
              {editingUser?.email}
            </DialogDescription>
          </DialogHeader>

          {editingFlags && (
            <div className="space-y-6 py-4">
              {/* Premium Status */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Estado Premium</Label>
                  <p className="text-xs text-muted-foreground">
                    Activa todas las funciones premium
                  </p>
                </div>
                <Switch
                  checked={editingFlags.isPremium}
                  onCheckedChange={(checked) =>
                    setEditingFlags({
                      ...editingFlags,
                      isPremium: checked,
                      // Enable all features when setting premium
                      ...(checked
                        ? {
                            aiChat: true,
                            aiAutoExtract: true,
                            aiRecap: true,
                            aiMedicationAnalysis: true,
                            whatsappNotifications: true,
                            multiPatient: true,
                            maxPatients: 10,
                          }
                        : {}),
                    })
                  }
                />
              </div>

              {/* Premium Until */}
              <div className="space-y-2">
                <Label htmlFor="premiumUntil">Fecha de vencimiento</Label>
                <Input
                  id="premiumUntil"
                  type="date"
                  value={editingFlags.premiumUntil}
                  onChange={(e) =>
                    setEditingFlags({ ...editingFlags, premiumUntil: e.target.value })
                  }
                />
              </div>

              {/* Max Patients */}
              <div className="space-y-2">
                <Label htmlFor="maxPatients">Maximo de pacientes</Label>
                <Input
                  id="maxPatients"
                  type="number"
                  min={1}
                  max={100}
                  value={editingFlags.maxPatients}
                  onChange={(e) =>
                    setEditingFlags({
                      ...editingFlags,
                      maxPatients: parseInt(e.target.value) || 1,
                    })
                  }
                />
              </div>

              {/* Individual Features */}
              <div className="space-y-3">
                <Label>Funciones individuales</Label>

                <div className="flex items-center justify-between">
                  <span className="text-sm">Asistente IA</span>
                  <Switch
                    checked={editingFlags.aiChat}
                    onCheckedChange={(checked) =>
                      setEditingFlags({ ...editingFlags, aiChat: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">Preguntas Automaticas</span>
                  <Switch
                    checked={editingFlags.aiAutoExtract}
                    onCheckedChange={(checked) =>
                      setEditingFlags({ ...editingFlags, aiAutoExtract: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">Resumen Diario</span>
                  <Switch
                    checked={editingFlags.aiRecap}
                    onCheckedChange={(checked) =>
                      setEditingFlags({ ...editingFlags, aiRecap: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">Notificaciones WhatsApp</span>
                  <Switch
                    checked={editingFlags.whatsappNotifications}
                    onCheckedChange={(checked) =>
                      setEditingFlags({ ...editingFlags, whatsappNotifications: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">Multi-paciente</span>
                  <Switch
                    checked={editingFlags.multiPatient}
                    onCheckedChange={(checked) =>
                      setEditingFlags({ ...editingFlags, multiPatient: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">Miembros ilimitados</span>
                  <Switch
                    checked={editingFlags.unlimitedMembers}
                    onCheckedChange={(checked) =>
                      setEditingFlags({ ...editingFlags, unlimitedMembers: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">Análisis IA Medicamentos</span>
                  <Switch
                    checked={editingFlags.aiMedicationAnalysis}
                    onCheckedChange={(checked) =>
                      setEditingFlags({ ...editingFlags, aiMedicationAnalysis: checked })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditingUser(null);
                setEditingFlags(null);
              }}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Save className="mr-2 h-4 w-4" />
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
