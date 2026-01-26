"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  FileText,
  Stethoscope,
  Activity,
  HelpCircle,
  Calendar,
  Clock,
  Plus,
  Loader2,
  User,
} from "lucide-react";
import { differenceInDays, format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

interface Patient {
  id: string;
  name: string;
  admissionDate: string;
}

interface TimelineEvent {
  id: string;
  type: "note" | "round" | "vital" | "medication" | "visitor" | "question";
  title: string;
  description: string;
  timestamp: string;
}

interface DashboardData {
  patient: Patient | null;
  pendingQuestions: number;
  scheduledRounds: number;
  recentEvents: TimelineEvent[];
}

export default function DashboardPage() {
  const t = useTranslations("Dashboard");
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  const [data, setData] = useState<DashboardData>({
    patient: null,
    pendingQuestions: 0,
    scheduledRounds: 0,
    recentEvents: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      // Fetch patient
      const patientRes = await fetch("/api/patient");
      let patient: Patient | null = null;
      if (patientRes.ok) {
        const patientData = await patientRes.json();
        patient = patientData.patient;
      }

      let pendingQuestions = 0;
      let scheduledRounds = 0;
      const recentEvents: TimelineEvent[] = [];

      if (patient) {
        // Fetch pending questions count
        const questionsRes = await fetch(
          `/api/questions?patientId=${patient.id}&status=PENDING`
        );
        if (questionsRes.ok) {
          const questionsData = await questionsRes.json();
          pendingQuestions = questionsData.questions?.length ?? 0;
        }

        // Fetch scheduled rounds count
        const roundsRes = await fetch(
          `/api/rounds?patientId=${patient.id}&type=scheduled`
        );
        if (roundsRes.ok) {
          const roundsData = await roundsRes.json();
          scheduledRounds = roundsData.rounds?.length ?? 0;
        }

        // Fetch recent timeline events
        const timelineRes = await fetch(`/api/timeline?patientId=${patient.id}&limit=5`);
        if (timelineRes.ok) {
          const timelineData = await timelineRes.json();
          recentEvents.push(...(timelineData.events ?? []));
        }
      }

      setData({ patient, pendingQuestions, scheduledRounds, recentEvents });
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const daysHospitalized = data.patient
    ? differenceInDays(new Date(), new Date(data.patient.admissionDate))
    : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">
          {data.patient ? `${t("welcome")}, ${data.patient.name}` : t("welcome")}
        </h1>
        <p className="text-muted-foreground">Coordinación de Cuidados Hospitalarios</p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("daysHospitalized")}</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data.patient ? daysHospitalized : "--"}
            </div>
            <p className="text-xs text-muted-foreground">
              {data.patient
                ? `Desde ${format(new Date(data.patient.admissionDate), "d MMM", { locale: es })}`
                : "Sin paciente registrado"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("pendingQuestions")}</CardTitle>
            <HelpCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.pendingQuestions}</div>
            <p className="text-xs text-muted-foreground">Para preguntar al médico</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("scheduledRounds")}</CardTitle>
            <Stethoscope className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.scheduledRounds}</div>
            <p className="text-xs text-muted-foreground">Próximas rondas médicas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Último registro</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data.recentEvents[0]
                ? formatDistanceToNow(new Date(data.recentEvents[0].timestamp), {
                    addSuffix: false,
                    locale: es,
                  })
                : "--"}
            </div>
            <p className="text-xs text-muted-foreground">
              {data.recentEvents[0] ? "hace" : "Sin actividad reciente"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>{t("quickActions")}</CardTitle>
          <CardDescription>Acciones frecuentes para registrar información</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Button asChild className="h-auto flex-col gap-2 py-4">
              <Link href={`/${locale}/notes/new`}>
                <FileText className="h-5 w-5" />
                <span>{t("addNote")}</span>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link href={`/${locale}/rounds`}>
                <Stethoscope className="h-5 w-5" />
                <span>{t("logRound")}</span>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link href={`/${locale}/vitals`}>
                <Activity className="h-5 w-5" />
                <span>{t("recordVitals")}</span>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link href={`/${locale}/questions`}>
                <Plus className="h-5 w-5" />
                <span>Agregar pregunta</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{t("recentActivity")}</CardTitle>
            <CardDescription>Últimos eventos registrados</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/${locale}/timeline`}>{t("viewAll")}</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {data.recentEvents.length > 0 ? (
            <div className="space-y-4">
              {data.recentEvents.map((event) => (
                <div key={event.id} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                    <EventIcon type={event.type} />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium">{event.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {event.description}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(event.timestamp), {
                        addSuffix: true,
                        locale: es,
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Clock className="h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-sm text-muted-foreground">No hay actividad reciente.</p>
              {!data.patient && (
                <>
                  <p className="text-sm text-muted-foreground">
                    Comienza registrando la información del paciente.
                  </p>
                  <Button asChild className="mt-4">
                    <Link href={`/${locale}/patient`}>
                      <User className="mr-2 h-4 w-4" />
                      Configurar paciente
                    </Link>
                  </Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EventIcon({ type }: { type: TimelineEvent["type"] }) {
  switch (type) {
    case "note":
      return <FileText className="h-4 w-4 text-muted-foreground" />;
    case "round":
      return <Stethoscope className="h-4 w-4 text-muted-foreground" />;
    case "vital":
      return <Activity className="h-4 w-4 text-muted-foreground" />;
    case "question":
      return <HelpCircle className="h-4 w-4 text-muted-foreground" />;
    default:
      return <Clock className="h-4 w-4 text-muted-foreground" />;
  }
}
