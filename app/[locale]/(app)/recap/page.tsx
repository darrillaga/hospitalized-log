"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { FileText, Loader2, CalendarIcon, Sparkles, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function RecapPage() {
  const t = useTranslations("Recap");
  const [patientId, setPatientId] = useState<string | null>(null);
  const [patientName, setPatientName] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [recap, setRecap] = useState<string | null>(null);
  const [eventCount, setEventCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);

  useEffect(() => {
    async function getPatient() {
      try {
        const response = await fetch("/api/patient");
        if (response.ok) {
          const data = await response.json();
          if (data.patient) {
            setPatientId(data.patient.id);
            setPatientName(data.patient.name);
          }
        }
      } catch (error) {
        console.error("Failed to get patient:", error);
      }
    }
    getPatient();
  }, []);

  const generateRecap = async () => {
    if (!patientId) return;

    setIsLoading(true);
    setHasGenerated(true);

    try {
      const response = await fetch("/api/recap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          date: selectedDate.toISOString(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setRecap(data.recap);
        setEventCount(data.eventCount ?? 0);
        if (!data.recap) {
          toast.info(data.message ?? "No hay eventos para esta fecha");
        }
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al generar resumen");
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date);
      setRecap(null);
      setHasGenerated(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <FileText className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">
              {patientName ? `Resumen de ${patientName}` : "Resumen diario"}
            </p>
          </div>
        </div>
      </div>

      {/* Date Selector */}
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-6 sm:flex-row sm:justify-between">
          <div>
            <p className="font-medium">Fecha del resumen</p>
            <p className="text-sm text-muted-foreground">
              {format(selectedDate, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es })}
            </p>
          </div>
          <div className="flex gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  Cambiar fecha
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={handleDateSelect}
                  disabled={(date) => date > new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <Button onClick={generateRecap} disabled={isLoading || !patientId}>
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : hasGenerated ? (
                <RefreshCw className="mr-2 h-4 w-4" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              {hasGenerated ? "Regenerar" : "Generar resumen"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recap Content */}
      {isLoading ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">Generando resumen con IA...</p>
            <p className="text-sm text-muted-foreground">Esto puede tomar unos segundos</p>
          </CardContent>
        </Card>
      ) : recap ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Resumen del {format(selectedDate, "d 'de' MMMM", { locale: es })}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Basado en {eventCount} evento{eventCount !== 1 ? "s" : ""} registrado
              {eventCount !== 1 ? "s" : ""}
            </p>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none dark:prose-invert">
              {recap.split("\n").map((line, i) => {
                if (line.startsWith("##") || line.startsWith("**")) {
                  return (
                    <h3 key={i} className="mt-4 text-lg font-semibold">
                      {line.replace(/[#*]/g, "").trim()}
                    </h3>
                  );
                }
                if (line.startsWith("-") || line.startsWith("•")) {
                  return (
                    <li key={i} className="ml-4">
                      {line.replace(/^[-•]\s*/, "")}
                    </li>
                  );
                }
                if (line.trim()) {
                  return (
                    <p key={i} className="text-muted-foreground">
                      {line}
                    </p>
                  );
                }
                return null;
              })}
            </div>
          </CardContent>
        </Card>
      ) : hasGenerated ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-center text-muted-foreground">
              No hay eventos registrados para esta fecha
            </p>
            <p className="text-sm text-muted-foreground">
              Selecciona otra fecha o registra actividades
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Sparkles className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-center text-muted-foreground">{t("emptyState")}</p>
            <p className="text-sm text-muted-foreground">
              Presiona &ldquo;Generar resumen&rdquo; para crear un resumen con IA
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
