"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Plus, Users, Loader2, LogOut, Trash2, Clock } from "lucide-react";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

interface Visitor {
  id: string;
  name: string;
  relationship: string | null;
  visitedAt: string;
  leftAt: string | null;
  notes: string | null;
  loggedByUser: {
    id: string;
    name: string | null;
  };
}

export default function VisitorsPage() {
  const t = useTranslations("Visitors");
  const tCommon = useTranslations("Common");

  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [markingLeftId, setMarkingLeftId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function getPatient() {
      try {
        const response = await fetch("/api/patient");
        if (response.ok) {
          const data = await response.json();
          if (data.patient) {
            setPatientId(data.patient.id);
          }
        }
      } catch (error) {
        console.error("Failed to get patient:", error);
      }
    }
    getPatient();
  }, []);

  const fetchVisitors = useCallback(async () => {
    if (!patientId) return;

    try {
      const response = await fetch(`/api/visitors?patientId=${patientId}`);
      if (response.ok) {
        const data = await response.json();
        setVisitors(data.visitors ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch visitors:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) {
      fetchVisitors();
    }
  }, [patientId, fetchVisitors]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !name.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/visitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          name: name.trim(),
          relationship: relationship.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      });

      if (response.ok) {
        const visitor = await response.json();
        setVisitors((prev) => [visitor, ...prev]);
        setShowAddForm(false);
        setName("");
        setRelationship("");
        setNotes("");
        toast.success("Visitante registrado");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al registrar");
      }
    } catch {
      toast.error("Error al registrar");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkLeft = async (visitorId: string) => {
    setMarkingLeftId(visitorId);
    try {
      const response = await fetch(`/api/visitors/${visitorId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leftAt: new Date().toISOString() }),
      });

      if (response.ok) {
        const visitor = await response.json();
        setVisitors((prev) =>
          prev.map((v) => (v.id === visitorId ? visitor : v))
        );
        toast.success("Salida registrada");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al registrar salida");
      }
    } catch {
      toast.error("Error al registrar salida");
    } finally {
      setMarkingLeftId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/visitors/${deleteId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setVisitors((prev) => prev.filter((v) => v.id !== deleteId));
        toast.success("Registro eliminado");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al eliminar");
      }
    } catch {
      toast.error("Error al eliminar");
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const currentVisitors = visitors.filter((v) => !v.leftAt);
  const pastVisitors = visitors.filter((v) => v.leftAt);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Users className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("title")}</h1>
            <p className="text-muted-foreground">
              {currentVisitors.length} visitante{currentVisitors.length !== 1 ? "s" : ""} ahora
            </p>
          </div>
        </div>
        <Button onClick={() => setShowAddForm(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t("logVisitor")}
        </Button>
      </div>

      {/* Current Visitors */}
      {currentVisitors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Badge variant="default" className="animate-pulse">
                Ahora
              </Badge>
              Visitantes actuales
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {currentVisitors.map((visitor) => (
              <div
                key={visitor.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div>
                  <p className="font-medium">{visitor.name}</p>
                  {visitor.relationship && (
                    <p className="text-sm text-muted-foreground">
                      {visitor.relationship}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Llegó {formatDistanceToNow(new Date(visitor.visitedAt), {
                      addSuffix: true,
                      locale: es,
                    })}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleMarkLeft(visitor.id)}
                    disabled={markingLeftId === visitor.id}
                  >
                    {markingLeftId === visitor.id ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="mr-2 h-4 w-4" />
                    )}
                    Salió
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteId(visitor.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Visitors List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : visitors.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-center text-muted-foreground">
              {t("noVisitors")}
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => setShowAddForm(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              {t("logVisitor")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        pastVisitors.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Historial de visitas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pastVisitors.map((visitor) => (
                <div
                  key={visitor.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">{visitor.name}</p>
                    {visitor.relationship && (
                      <p className="text-sm text-muted-foreground">
                        {visitor.relationship}
                      </p>
                    )}
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>
                        {format(new Date(visitor.visitedAt), "d MMM, HH:mm", {
                          locale: es,
                        })}
                        {visitor.leftAt && (
                          <>
                            {" → "}
                            {format(new Date(visitor.leftAt), "HH:mm", {
                              locale: es,
                            })}
                          </>
                        )}
                      </span>
                    </div>
                    {visitor.notes && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {visitor.notes}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteId(visitor.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )
      )}

      {/* Add Visitor Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent>
          <form onSubmit={handleAdd}>
            <DialogHeader>
              <DialogTitle>{t("logVisitor")}</DialogTitle>
              <DialogDescription>
                Registra un nuevo visitante
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t("name")} *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nombre del visitante"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="relationship">{t("relationship")}</Label>
                <Input
                  id="relationship"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Familiar, amigo, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">{t("notes")}</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notas adicionales..."
                  className="min-h-[80px]"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddForm(false)}
                disabled={isSubmitting}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" disabled={!name.trim() || isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {tCommon("save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar registro</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas eliminar este registro de visita?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {tCommon("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {tCommon("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
