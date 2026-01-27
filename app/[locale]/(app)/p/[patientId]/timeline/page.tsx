"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { format, isToday, isYesterday, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Card, CardContent } from "@/components/ui/card";
import { TimelineItem, type TimelineEventType } from "@/components/timeline/timeline-item";
import { TimelineFilter } from "@/components/timeline/timeline-filter";
import { Clock, Loader2 } from "lucide-react";
import { useCurrentPatient } from "@/components/providers/patient-provider";

interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  title: string;
  description: string;
  timestamp: string;
  author?: {
    name: string | null;
    image: string | null;
  };
  metadata?: Record<string, string>;
  isVoice?: boolean;
}

// Group events by date
function groupEventsByDate(events: TimelineEvent[]): Map<string, TimelineEvent[]> {
  const groups = new Map<string, TimelineEvent[]>();

  for (const event of events) {
    const date = parseISO(event.timestamp);
    let dateKey: string;

    if (isToday(date)) {
      dateKey = "Hoy";
    } else if (isYesterday(date)) {
      dateKey = "Ayer";
    } else {
      dateKey = format(date, "EEEE, d 'de' MMMM", { locale: es });
    }

    if (!groups.has(dateKey)) {
      groups.set(dateKey, []);
    }
    groups.get(dateKey)!.push(event);
  }

  return groups;
}

export default function PatientTimelinePage() {
  const t = useTranslations("Navigation");
  const pathname = usePathname();

  // Get patientId from URL
  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  // Get patient from context
  const { patient } = useCurrentPatient();

  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<TimelineEventType | "all">("all");

  const fetchTimeline = useCallback(async () => {
    if (!patientId) return;

    setIsLoading(true);
    try {
      const typeParam = filter !== "all" ? `&type=${filter}` : "";
      const response = await fetch(`/api/timeline?patientId=${patientId}${typeParam}`);
      if (response.ok) {
        const data = await response.json();
        setEvents(data.events ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch timeline:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId, filter]);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  const groupedEvents = groupEventsByDate(events);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">{t("timeline")}</h1>
        <p className="text-muted-foreground">
          {patient
            ? `Historial cronologico de ${patient.name}`
            : "Historial cronologico de todos los eventos del paciente"}
        </p>
      </div>

      {/* Filter */}
      <TimelineFilter activeFilter={filter} onFilterChange={setFilter} />

      {/* Timeline */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : events.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Clock className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-lg font-medium">Sin eventos</p>
            <p className="text-sm text-muted-foreground">
              {filter === "all"
                ? "No hay eventos registrados todavia."
                : `No hay ${t(filter === "note" ? "notes" : filter === "round" ? "rounds" : filter === "medication" ? "medications" : filter === "vital" ? "vitals" : filter === "visitor" ? "visitors" : "questions").toLowerCase()} registrados.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Array.from(groupedEvents.entries()).map(([date, dateEvents]) => (
            <div key={date}>
              <h2 className="mb-4 text-lg font-semibold capitalize">{date}</h2>
              <div className="space-y-0">
                {dateEvents.map((event) => (
                  <TimelineItem
                    key={event.id}
                    type={event.type}
                    title={event.title}
                    description={event.description}
                    timestamp={event.timestamp}
                    author={event.author}
                    metadata={event.metadata}
                    isVoice={event.isVoice}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
