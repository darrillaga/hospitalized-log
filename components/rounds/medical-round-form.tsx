"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Loader2, Save, X } from "lucide-react";

interface MedicalRoundFormProps {
  patientId: string;
  initialData?: {
    id?: string;
    doctorName: string;
    specialty: string;
    notes: string;
    scheduledAt: string | null;
    completedAt: string | null;
  };
  onSubmit: (data: {
    doctorName: string;
    specialty: string;
    notes: string;
    scheduledAt: string | null;
    completedAt: string | null;
  }) => Promise<void>;
  onCancel: () => void;
  isEditing?: boolean;
}

export function MedicalRoundForm({
  patientId: _patientId,
  initialData,
  onSubmit,
  onCancel,
  isEditing = false,
}: MedicalRoundFormProps) {
  const t = useTranslations("Rounds");
  const tCommon = useTranslations("Common");

  const [isPastRound, setIsPastRound] = useState(
    initialData?.completedAt ? true : !initialData?.scheduledAt
  );
  const [doctorName, setDoctorName] = useState(initialData?.doctorName ?? "");
  const [specialty, setSpecialty] = useState(initialData?.specialty ?? "");
  const [notes, setNotes] = useState(initialData?.notes ?? "");
  const [dateTime, setDateTime] = useState(() => {
    if (initialData?.completedAt) {
      return formatDateTimeLocal(new Date(initialData.completedAt));
    }
    if (initialData?.scheduledAt) {
      return formatDateTimeLocal(new Date(initialData.scheduledAt));
    }
    return formatDateTimeLocal(new Date());
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  function formatDateTimeLocal(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!doctorName.trim() || !notes.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const dateValue = dateTime ? new Date(dateTime).toISOString() : null;

      await onSubmit({
        doctorName: doctorName.trim(),
        specialty: specialty.trim() || "",
        notes: notes.trim(),
        scheduledAt: isPastRound ? null : dateValue,
        completedAt: isPastRound ? dateValue : null,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle>{isEditing ? t("editRound") : t("addRound")}</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Past/Scheduled Toggle */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="round-type" className="text-base">
                {isPastRound ? "Ronda completada" : "Ronda programada"}
              </Label>
              <p className="text-sm text-muted-foreground">
                {isPastRound
                  ? "Registrar una ronda que ya ocurrió"
                  : "Programar una ronda futura"}
              </p>
            </div>
            <Switch
              id="round-type"
              checked={!isPastRound}
              onCheckedChange={(checked) => setIsPastRound(!checked)}
            />
          </div>

          {/* Doctor Name */}
          <div className="space-y-2">
            <Label htmlFor="doctorName">{t("doctorName")} *</Label>
            <Input
              id="doctorName"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="Dr. García"
              required
            />
          </div>

          {/* Specialty */}
          <div className="space-y-2">
            <Label htmlFor="specialty">{t("specialty")}</Label>
            <Input
              id="specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Cardiología, Oncología, etc."
            />
          </div>

          {/* Date/Time */}
          <div className="space-y-2">
            <Label htmlFor="dateTime">
              {isPastRound ? t("completedAt") : t("scheduledFor")} *
            </Label>
            <Input
              id="dateTime"
              type="datetime-local"
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              required
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">{t("notes")} *</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas de la ronda médica..."
              className="min-h-[120px]"
              required
            />
          </div>
        </CardContent>

        <CardFooter className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            <X className="mr-2 h-4 w-4" />
            {tCommon("cancel")}
          </Button>
          <Button
            type="submit"
            disabled={!doctorName.trim() || !notes.trim() || isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {tCommon("save")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
