"use client";

import { formatDistanceToNow, format } from "date-fns";
import { es } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  FileText,
  Stethoscope,
  Pill,
  Activity,
  Users,
  HelpCircle,
  Mic,
  type LucideIcon,
} from "lucide-react";

export type TimelineEventType = "note" | "round" | "medication" | "vital" | "visitor" | "question";

interface TimelineItemProps {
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

const eventConfig: Record<TimelineEventType, { icon: LucideIcon; color: string; label: string }> = {
  note: { icon: FileText, color: "bg-blue-500", label: "Nota" },
  round: { icon: Stethoscope, color: "bg-green-500", label: "Ronda" },
  medication: { icon: Pill, color: "bg-purple-500", label: "Medicamento" },
  vital: { icon: Activity, color: "bg-orange-500", label: "Signo vital" },
  visitor: { icon: Users, color: "bg-pink-500", label: "Visitante" },
  question: { icon: HelpCircle, color: "bg-yellow-500", label: "Pregunta" },
};

export function TimelineItem({
  type,
  title,
  description,
  timestamp,
  author,
  metadata,
  isVoice,
}: TimelineItemProps) {
  const config = eventConfig[type];
  const Icon = config.icon;

  const timeAgo = formatDistanceToNow(new Date(timestamp), {
    addSuffix: true,
    locale: es,
  });

  const formattedTime = format(new Date(timestamp), "HH:mm", { locale: es });

  const authorInitials =
    author?.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "U";

  return (
    <div className="relative flex gap-4 pb-8 last:pb-0">
      {/* Timeline line */}
      <div className="absolute left-[19px] top-10 h-[calc(100%-24px)] w-[2px] bg-border last:hidden" />

      {/* Icon */}
      <div
        className={cn(
          "relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white",
          config.color
        )}
      >
        <Icon className="h-5 w-5" />
      </div>

      {/* Content */}
      <div className="flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{config.label}</Badge>
          {isVoice && (
            <Badge variant="outline" className="gap-1">
              <Mic className="h-3 w-3" />
              Voz
            </Badge>
          )}
          <span className="text-xs text-muted-foreground">
            {formattedTime} · {timeAgo}
          </span>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <h4 className="font-medium">{title}</h4>
          <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{description}</p>

          {metadata && Object.keys(metadata).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(metadata).map(([key, value]) => (
                <Badge key={key} variant="outline" className="text-xs">
                  {key}: {value}
                </Badge>
              ))}
            </div>
          )}

          {author && (
            <div className="mt-3 flex items-center gap-2 border-t pt-3">
              <Avatar className="h-6 w-6">
                <AvatarImage src={author.image ?? undefined} />
                <AvatarFallback className="text-xs">{authorInitials}</AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground">{author.name ?? "Usuario"}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
