"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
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
import { Plus, Stethoscope, Loader2, Pencil, Trash2, Calendar, Clock } from "lucide-react";
import { toast } from "sonner";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { es } from "date-fns/locale";
import { MedicalRoundForm } from "@/components/rounds/medical-round-form";

interface MedicalRound {
  id: string;
  doctorName: string;
  specialty: string | null;
  notes: string;
  scheduledAt: string | null;
  completedAt: string | null;
  createdAt: string;
  createdBy: {
    id: string;
    name: string | null;
    image: string | null;
  };
}

// Temporary: using first patient
const TEMP_PATIENT_ID = "temp-patient-id";

export default function RoundsPage() {
  const t = useTranslations("Rounds");
  const tCommon = useTranslations("Common");

  const [rounds, setRounds] = useState<MedicalRound[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRound, setEditingRound] = useState<MedicalRound | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [patientId, setPatientId] = useState<string | null>(null);

  // Fetch patient (for now, get first one or create)
  useEffect(() => {
    async function getOrCreatePatient() {
      try {
        const response = await fetch("/api/patient");
        if (response.ok) {
          const data = await response.json();
          if (data.patient) {
            setPatientId(data.patient.id);
            return;
          }
        }
        // Create a default patient if none exists
        const createResponse = await fetch("/api/patient", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Paciente",
            hospital: "Hospital",
            admissionDate: new Date().toISOString(),
          }),
        });
        if (createResponse.ok) {
          const newPatient = await createResponse.json();
          setPatientId(newPatient.id);
        }
      } catch (error) {
        console.error("Failed to get/create patient:", error);
        // Use temp ID as fallback
        setPatientId(TEMP_PATIENT_ID);
      }
    }
    getOrCreatePatient();
  }, []);

  const fetchRounds = useCallback(async () => {
    if (!patientId) return;

    try {
      const response = await fetch(`/api/rounds?patientId=${patientId}`);
      if (response.ok) {
        const data = await response.json();
        setRounds(data.rounds ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch rounds:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) {
      fetchRounds();
    }
  }, [patientId, fetchRounds]);

  const handleCreate = async (data: {
    doctorName: string;
    specialty: string;
    notes: string;
    scheduledAt: string | null;
    completedAt: string | null;
  }) => {
    if (!patientId) return;

    const response = await fetch("/api/rounds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, patientId }),
    });

    if (response.ok) {
      const round = await response.json();
      setRounds((prev) => [round, ...prev]);
      setShowForm(false);
      toast.success("Ronda registrada");
    } else {
      const error = await response.json();
      toast.error(error.error ?? "Error al registrar ronda");
    }
  };

  const handleUpdate = async (data: {
    doctorName: string;
    specialty: string;
    notes: string;
    scheduledAt: string | null;
    completedAt: string | null;
  }) => {
    if (!editingRound) return;

    const response = await fetch(`/api/rounds/${editingRound.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (response.ok) {
      const round = await response.json();
      setRounds((prev) =>
        prev.map((r) => (r.id === round.id ? round : r))
      );
      setEditingRound(null);
      toast.success("Ronda actualizada");
    } else {
      const error = await response.json();
      toast.error(error.error ?? "Error al actualizar ronda");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/rounds/${deleteId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setRounds((prev) => prev.filter((r) => r.id !== deleteId));
        toast.success("Ronda eliminada");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al eliminar ronda");
      }
    } catch {
      toast.error("Error al eliminar ronda");
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const pastRounds = rounds.filter((r) => r.completedAt !== null);
  const scheduledRounds = rounds
    .filter((r) => r.completedAt === null && r.scheduledAt !== null)
    .sort((a, b) => {
      if (!a.scheduledAt || !b.scheduledAt) return 0;
      return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
    });

  if (showForm) {
    return (
      <div className="space-y-6">
        <MedicalRoundForm
          patientId={patientId ?? TEMP_PATIENT_ID}
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
        />
      </div>
    );
  }

  if (editingRound) {
    return (
      <div className="space-y-6">
        <MedicalRoundForm
          patientId={patientId ?? TEMP_PATIENT_ID}
          initialData={{
            id: editingRound.id,
            doctorName: editingRound.doctorName,
            specialty: editingRound.specialty ?? "",
            notes: editingRound.notes,
            scheduledAt: editingRound.scheduledAt,
            completedAt: editingRound.completedAt,
          }}
          onSubmit={handleUpdate}
          onCancel={() => setEditingRound(null)}
          isEditing
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Stethoscope className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("title")}</h1>
            <p className="text-muted-foreground">
              {rounds.length} ronda{rounds.length !== 1 ? "s" : ""} registrada{rounds.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t("addRound")}
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="scheduled" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="scheduled" className="gap-2">
            <Calendar className="h-4 w-4" />
            {t("scheduledRounds")} ({scheduledRounds.length})
          </TabsTrigger>
          <TabsTrigger value="past" className="gap-2">
            <Clock className="h-4 w-4" />
            {t("pastRounds")} ({pastRounds.length})
          </TabsTrigger>
        </TabsList>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <TabsContent value="scheduled" className="space-y-4">
              {scheduledRounds.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Calendar className="h-12 w-12 text-muted-foreground/50" />
                    <p className="mt-4 text-center text-muted-foreground">
                      No hay rondas programadas
                    </p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => setShowForm(true)}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Programar ronda
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                scheduledRounds.map((round) => (
                  <RoundCard
                    key={round.id}
                    round={round}
                    onEdit={() => setEditingRound(round)}
                    onDelete={() => setDeleteId(round.id)}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="past" className="space-y-4">
              {pastRounds.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Stethoscope className="h-12 w-12 text-muted-foreground/50" />
                    <p className="mt-4 text-center text-muted-foreground">
                      {t("noRounds")}
                    </p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => setShowForm(true)}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Registrar ronda
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                pastRounds.map((round) => (
                  <RoundCard
                    key={round.id}
                    round={round}
                    onEdit={() => setEditingRound(round)}
                    onDelete={() => setDeleteId(round.id)}
                  />
                ))
              )}
            </TabsContent>
          </>
        )}
      </Tabs>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteRound")}</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas eliminar esta ronda? Esta acción no se puede deshacer.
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

function RoundCard({
  round,
  onEdit,
  onDelete,
}: {
  round: MedicalRound;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isScheduled = round.completedAt === null && round.scheduledAt !== null;
  const dateValue = round.completedAt ?? round.scheduledAt;
  const date = dateValue ? new Date(dateValue) : null;
  const isUpcoming = isScheduled && date && !isPast(date);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              {round.doctorName}
              {isUpcoming && (
                <Badge variant="default" className="ml-2">
                  Próximo
                </Badge>
              )}
            </CardTitle>
            {round.specialty && (
              <CardDescription>{round.specialty}</CardDescription>
            )}
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={onEdit}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm">{round.notes}</p>
        {date && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {isScheduled ? <Calendar className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
            <span>
              {format(date, "d MMM yyyy, HH:mm", { locale: es })}
              {isUpcoming && (
                <span className="ml-1">
                  ({formatDistanceToNow(date, { addSuffix: true, locale: es })})
                </span>
              )}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
