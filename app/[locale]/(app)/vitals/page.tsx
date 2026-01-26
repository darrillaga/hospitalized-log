"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Activity, Loader2, Heart, Thermometer, Droplets, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { es } from "date-fns/locale";

const VITAL_TYPES = [
  { value: "BLOOD_PRESSURE", label: "Presión arterial", unit: "mmHg", icon: Heart, placeholder: "120/80" },
  { value: "TEMPERATURE", label: "Temperatura", unit: "°C", icon: Thermometer, placeholder: "36.5" },
  { value: "OXYGEN", label: "Saturación O₂", unit: "%", icon: Droplets, placeholder: "98" },
  { value: "HEART_RATE", label: "Frecuencia cardíaca", unit: "bpm", icon: Heart, placeholder: "75" },
  { value: "PAIN_LEVEL", label: "Nivel de dolor", unit: "/10", icon: AlertCircle, placeholder: "3" },
] as const;

type VitalType = typeof VITAL_TYPES[number]["value"];

interface VitalSign {
  id: string;
  type: VitalType;
  value: string;
  unit: string;
  notes: string | null;
  recordedAt: string;
  recordedByUser: {
    id: string;
    name: string | null;
  };
}

export default function VitalsPage() {
  const t = useTranslations("Vitals");
  const tCommon = useTranslations("Common");

  const [vitals, setVitals] = useState<VitalSign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedType, setSelectedType] = useState<VitalType | null>(null);

  // Form state
  const [type, setType] = useState<VitalType>("BLOOD_PRESSURE");
  const [value, setValue] = useState("");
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

  const fetchVitals = useCallback(async () => {
    if (!patientId) return;

    try {
      const response = await fetch(`/api/vitals?patientId=${patientId}`);
      if (response.ok) {
        const data = await response.json();
        setVitals(data.vitals ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch vitals:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) {
      fetchVitals();
    }
  }, [patientId, fetchVitals]);

  const handleQuickAdd = (vitalType: VitalType) => {
    setType(vitalType);
    setSelectedType(vitalType);
    setValue("");
    setNotes("");
    setShowAddForm(true);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !value.trim()) return;

    const vitalInfo = VITAL_TYPES.find((v) => v.value === type);

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/vitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          type,
          value: value.trim(),
          unit: vitalInfo?.unit ?? "",
          notes: notes.trim() || undefined,
        }),
      });

      if (response.ok) {
        const vital = await response.json();
        setVitals((prev) => [vital, ...prev]);
        setShowAddForm(false);
        setValue("");
        setNotes("");
        toast.success("Signo vital registrado");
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

  const getVitalsByType = (vitalType: VitalType) => {
    return vitals.filter((v) => v.type === vitalType);
  };

  const getLatestVital = (vitalType: VitalType) => {
    const filtered = getVitalsByType(vitalType);
    return filtered.length > 0 ? filtered[0] : null;
  };

  const selectedVitalInfo = selectedType
    ? VITAL_TYPES.find((v) => v.value === selectedType)
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Activity className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-muted-foreground">
            {vitals.length} registro{vitals.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Quick Add Buttons */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {VITAL_TYPES.map((vitalType) => {
          const Icon = vitalType.icon;
          const latest = getLatestVital(vitalType.value);

          return (
            <Card
              key={vitalType.value}
              className="cursor-pointer transition-colors hover:bg-muted/50"
              onClick={() => handleQuickAdd(vitalType.value)}
            >
              <CardContent className="p-4">
                <div className="flex flex-col items-center gap-2 text-center">
                  <Icon className="h-6 w-6 text-muted-foreground" />
                  <span className="text-xs font-medium">{vitalType.label}</span>
                  {latest && (
                    <span className="text-lg font-bold">
                      {latest.value}
                      <span className="text-xs font-normal text-muted-foreground">
                        {vitalType.unit}
                      </span>
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Vitals List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : vitals.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Activity className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-center text-muted-foreground">
              {t("noVitals")}
            </p>
            <p className="text-sm text-muted-foreground">
              Toca un tipo de signo vital arriba para registrar
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Historial</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {vitals.map((vital) => {
                const vitalInfo = VITAL_TYPES.find((v) => v.value === vital.type);
                const Icon = vitalInfo?.icon ?? Activity;

                return (
                  <div
                    key={vital.id}
                    className="flex items-center gap-4 rounded-lg border p-3"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium">{vitalInfo?.label}</span>
                        <span className="text-lg font-bold">
                          {vital.value}
                          <span className="text-sm font-normal text-muted-foreground">
                            {vital.unit}
                          </span>
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(vital.recordedAt), "d MMM yyyy, HH:mm", {
                          locale: es,
                        })}
                      </p>
                      {vital.notes && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {vital.notes}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Vital Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent>
          <form onSubmit={handleAdd}>
            <DialogHeader>
              <DialogTitle>{t("recordVitals")}</DialogTitle>
              <DialogDescription>
                {selectedVitalInfo
                  ? `Registrar ${selectedVitalInfo.label.toLowerCase()}`
                  : "Selecciona el tipo de signo vital"}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={type} onValueChange={(v) => setType(v as VitalType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VITAL_TYPES.map((v) => (
                      <SelectItem key={v.value} value={v.value}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="value">{t("value")} *</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="value"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder={VITAL_TYPES.find((v) => v.value === type)?.placeholder}
                    required
                  />
                  <span className="text-sm text-muted-foreground">
                    {VITAL_TYPES.find((v) => v.value === type)?.unit}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notas (opcional)</Label>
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
              <Button type="submit" disabled={!value.trim() || isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {tCommon("save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
