"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Plus, Pill, Loader2, Check, Trash2, Clock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { MedicationImageUpload } from "@/components/medication/medication-image-upload";
import { MedicationAnalysisResults } from "@/components/medication/medication-analysis-results";
import type { MedicationAnalysisResult } from "@/lib/ai/openai";
import Image from "next/image";

interface MedicationLog {
  id: string;
  administeredAt: string;
  notes: string | null;
  administeredByUser: {
    id: string;
    name: string | null;
  };
}

interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate: string | null;
  active: boolean;
  imageUrl: string | null;
  logs: MedicationLog[];
}

export default function MedicationsPage() {
  const t = useTranslations("Medications");
  const tCommon = useTranslations("Common");

  const [medications, setMedications] = useState<Medication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [loggingId, setLoggingId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // AI Analysis state
  const [analysis, setAnalysis] = useState<MedicationAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasAiFeature, setHasAiFeature] = useState(false);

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

  useEffect(() => {
    async function fetchFeatures() {
      try {
        const response = await fetch("/api/user/features");
        if (response.ok) {
          const data = await response.json();
          setHasAiFeature(data.flags?.aiMedicationAnalysis === true);
        }
      } catch (error) {
        console.error("Failed to fetch features:", error);
      }
    }
    fetchFeatures();
  }, []);

  const fetchMedications = useCallback(async () => {
    if (!patientId) return;

    try {
      const response = await fetch(`/api/medications?patientId=${patientId}`);
      if (response.ok) {
        const data = await response.json();
        setMedications(data.medications ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch medications:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) {
      fetchMedications();
    }
  }, [patientId, fetchMedications]);

  const resetFormState = () => {
    setName("");
    setDosage("");
    setFrequency("");
    setImageUrl(null);
    setAnalysis(null);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !name.trim() || !dosage.trim() || !frequency.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/medications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          name: name.trim(),
          dosage: dosage.trim(),
          frequency: frequency.trim(),
          startDate: new Date().toISOString(),
          ...(imageUrl && { imageUrl }),
        }),
      });

      if (response.ok) {
        const medication = await response.json();
        setMedications((prev) => [{ ...medication, logs: [] }, ...prev]);
        setShowAddForm(false);
        resetFormState();
        toast.success("Medicamento agregado");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al agregar medicamento");
      }
    } catch {
      toast.error("Error al agregar medicamento");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAnalyze = async () => {
    if (!patientId || !imageUrl) return;

    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/medications/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId, imageUrl }),
      });

      if (response.ok) {
        const data = await response.json();
        setAnalysis(data);
      } else {
        const error = await response.json();
        toast.error(error.error ?? t("analyzeError"));
      }
    } catch {
      toast.error(t("analyzeError"));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplySuggestions = (suggestions: { name: string; dosage: string; frequency: string }) => {
    setName(suggestions.name);
    setDosage(suggestions.dosage);
    setFrequency(suggestions.frequency);
  };

  const handleLogAdministration = async (medicationId: string) => {
    setLoggingId(medicationId);
    try {
      const response = await fetch(`/api/medications/${medicationId}/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (response.ok) {
        const log = await response.json();
        setMedications((prev) =>
          prev.map((m) => (m.id === medicationId ? { ...m, logs: [log, ...m.logs] } : m))
        );
        toast.success("Administración registrada");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al registrar");
      }
    } catch {
      toast.error("Error al registrar");
    } finally {
      setLoggingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/medications/${deleteId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setMedications((prev) => prev.filter((m) => m.id !== deleteId));
        toast.success("Medicamento eliminado");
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

  const activeMedications = medications.filter((m) => m.active);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Pill className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("title")}</h1>
            <p className="text-muted-foreground">
              {activeMedications.length} {t("activeMedications").toLowerCase()}
            </p>
          </div>
        </div>
        <Button onClick={() => setShowAddForm(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t("addMedication")}
        </Button>
      </div>

      {/* Medications List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : medications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Pill className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-center text-muted-foreground">{t("noMedications")}</p>
            <Button variant="outline" className="mt-4" onClick={() => setShowAddForm(true)}>
              <Plus className="mr-2 h-4 w-4" />
              {t("addMedication")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {medications.map((medication) => (
            <Card key={medication.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex gap-3">
                    {medication.imageUrl && (
                      <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-md border">
                        <Image
                          src={medication.imageUrl}
                          alt={medication.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {medication.name}
                        <Badge variant={medication.active ? "default" : "secondary"}>
                          {medication.active ? "Activo" : "Inactivo"}
                        </Badge>
                      </CardTitle>
                      <CardDescription>
                        {medication.dosage} - {medication.frequency}
                      </CardDescription>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setDeleteId(medication.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleLogAdministration(medication.id)}
                    disabled={loggingId === medication.id}
                  >
                    {loggingId === medication.id ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="mr-2 h-4 w-4" />
                    )}
                    {t("markAsGiven")}
                  </Button>
                </div>

                {medication.logs.length > 0 && (
                  <div className="space-y-1 border-t pt-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      Últimas administraciones:
                    </p>
                    {medication.logs.slice(0, 3).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center gap-2 text-xs text-muted-foreground"
                      >
                        <Clock className="h-3 w-3" />
                        <span>
                          {format(new Date(log.administeredAt), "d MMM, HH:mm", {
                            locale: es,
                          })}
                        </span>
                        <span>
                          (
                          {formatDistanceToNow(new Date(log.administeredAt), {
                            addSuffix: true,
                            locale: es,
                          })}
                          )
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Medication Dialog */}
      <Dialog
        open={showAddForm}
        onOpenChange={(open) => {
          setShowAddForm(open);
          if (!open) resetFormState();
        }}
      >
        <DialogContent>
          <form onSubmit={handleAdd}>
            <DialogHeader>
              <DialogTitle>{t("addMedication")}</DialogTitle>
              <DialogDescription>Ingresa los datos del medicamento</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* Image Upload */}
              <div className="space-y-2">
                <Label>{t("uploadImage")}</Label>
                <MedicationImageUpload
                  onImageUploaded={(url) => setImageUrl(url)}
                  onImageRemoved={() => {
                    setImageUrl(null);
                    setAnalysis(null);
                  }}
                  imageUrl={imageUrl}
                  disabled={isSubmitting}
                />
              </div>

              {/* Analyze Button */}
              {imageUrl && hasAiFeature && !analysis && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="w-full"
                >
                  {isAnalyzing ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="mr-2 h-4 w-4" />
                  )}
                  {isAnalyzing ? t("analyzing") : t("analyzeImage")}
                </Button>
              )}

              {imageUrl && !hasAiFeature && (
                <p className="text-xs text-muted-foreground">
                  {t("premiumFeature")}
                </p>
              )}

              {/* Analysis Results */}
              {analysis && (
                <MedicationAnalysisResults
                  analysis={analysis}
                  onApplySuggestions={handleApplySuggestions}
                />
              )}

              <div className="space-y-2">
                <Label htmlFor="name">{t("name")} *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Paracetamol"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dosage">{t("dosage")} *</Label>
                <Input
                  id="dosage"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  placeholder="500mg"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="frequency">{t("frequency")} *</Label>
                <Input
                  id="frequency"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  placeholder="Cada 8 horas"
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowAddForm(false);
                  resetFormState();
                }}
                disabled={isSubmitting}
              >
                {tCommon("cancel")}
              </Button>
              <Button
                type="submit"
                disabled={!name.trim() || !dosage.trim() || !frequency.trim() || isSubmitting}
              >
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
            <AlertDialogTitle>Eliminar medicamento</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas eliminar este medicamento? Se perderá el historial de
              administraciones.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{tCommon("cancel")}</AlertDialogCancel>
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
