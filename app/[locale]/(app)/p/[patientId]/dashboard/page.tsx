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
  Settings,
} from "lucide-react";
import { differenceInDays, format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { useCurrentPatient } from "@/components/providers/patient-provider";

interface TimelineEvent {
  id: string;
  type: "note" | "round" | "vital" | "medication" | "visitor" | "question";
  title: string;
  description: string;
  timestamp: string;
}

interface DashboardData {
  pendingQuestions: number;
  scheduledRounds: number;
  recentEvents: TimelineEvent[];
}

export default function PatientDashboardPage() {
  const t = useTranslations("Dashboard");
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  // Get patientId from URL
  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  // Get patient from context
  const { patient } = useCurrentPatient();

  const [data, setData] = useState<DashboardData>({
    pendingQuestions: 0,
    scheduledRounds: 0,
    recentEvents: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    if (!patientId) return;

    try {
      // Fetch pending questions count
      const questionsRes = await fetch(`/api/questions?patientId=${patientId}&status=PENDING`);
      let pendingQuestions = 0;
      if (questionsRes.ok) {
        const questionsData = await questionsRes.json();
        pendingQuestions = questionsData.questions?.length ?? 0;
      }

      // Fetch scheduled rounds count
      const roundsRes = await fetch(`/api/rounds?patientId=${patientId}&type=scheduled`);
      let scheduledRounds = 0;
      if (roundsRes.ok) {
        const roundsData = await roundsRes.json();
        scheduledRounds = roundsData.rounds?.length ?? 0;
      }

      // Fetch recent timeline events
      const timelineRes = await fetch(`/api/timeline?patientId=${patientId}&limit=5`);
      const recentEvents: TimelineEvent[] = [];
      if (timelineRes.ok) {
        const timelineData = await timelineRes.json();
        recentEvents.push(...(timelineData.events ?? []));
      }

      setData({ pendingQuestions, scheduledRounds, recentEvents });
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const daysHospitalized = patient
    ? differenceInDays(new Date(), new Date(patient.admissionDate))
    : 0;

  // Build patient-scoped href
  const getPatientHref = (path: string) => `/${locale}/p/${patientId}${path}`;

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
          {patient ? `${t("welcome")}, ${patient.name}` : t("welcome")}
        </h1>
        <p className="text-muted-foreground">
          {patient?.hospital ?? "Coordinacion de Cuidados Hospitalarios"}
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("daysHospitalized")}</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{patient ? daysHospitalized : "--"}</div>
            <p className="text-xs text-muted-foreground">
              {patient
                ? `Desde ${format(new Date(patient.admissionDate), "d MMM", { locale: es })}`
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
            <p className="text-xs text-muted-foreground">Para preguntar al medico</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("scheduledRounds")}</CardTitle>
            <Stethoscope className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.scheduledRounds}</div>
            <p className="text-xs text-muted-foreground">Proximas rondas medicas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ultimo registro</CardTitle>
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
          <CardDescription>Acciones frecuentes para registrar informacion</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Button asChild className="h-auto flex-col gap-2 py-4">
              <Link href={getPatientHref("/notes/new")}>
                <FileText className="h-5 w-5" />
                <span>{t("addNote")}</span>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link href={getPatientHref("/rounds")}>
                <Stethoscope className="h-5 w-5" />
                <span>{t("logRound")}</span>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link href={getPatientHref("/vitals")}>
                <Activity className="h-5 w-5" />
                <span>{t("recordVitals")}</span>
              </Link>
            </Button>

            <Button asChild variant="outline" className="h-auto flex-col gap-2 py-4">
              <Link href={getPatientHref("/questions")}>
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
            <CardDescription>Ultimos eventos registrados</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href={getPatientHref("/timeline")}>{t("viewAll")}</Link>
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
                    <p className="line-clamp-1 text-xs text-muted-foreground">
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
              <p className="text-sm text-muted-foreground">
                Comienza registrando notas o rondas medicas.
              </p>
              <Button asChild className="mt-4">
                <Link href={getPatientHref("/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  Configurar paciente
                </Link>
              </Button>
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
