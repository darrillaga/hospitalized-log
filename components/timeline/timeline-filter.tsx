"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { FileText, Stethoscope, Pill, Activity, Users, HelpCircle, LayoutList } from "lucide-react";
import { type TimelineEventType } from "./timeline-item";

interface TimelineFilterProps {
  activeFilter: TimelineEventType | "all";
  onFilterChange: (filter: TimelineEventType | "all") => void;
}

const filters: { value: TimelineEventType | "all"; icon: typeof LayoutList; labelKey: string }[] = [
  { value: "all", icon: LayoutList, labelKey: "all" },
  { value: "note", icon: FileText, labelKey: "notes" },
  { value: "round", icon: Stethoscope, labelKey: "rounds" },
  { value: "medication", icon: Pill, labelKey: "medications" },
  { value: "vital", icon: Activity, labelKey: "vitals" },
  { value: "visitor", icon: Users, labelKey: "visitors" },
  { value: "question", icon: HelpCircle, labelKey: "questions" },
];

export function TimelineFilter({ activeFilter, onFilterChange }: TimelineFilterProps) {
  const t = useTranslations("Navigation");

  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <Button
          key={filter.value}
          variant={activeFilter === filter.value ? "default" : "outline"}
          size="sm"
          onClick={() => onFilterChange(filter.value)}
          className="gap-2"
        >
          <filter.icon className="h-4 w-4" />
          <span className="hidden sm:inline">
            {filter.value === "all" ? "Todos" : t(filter.labelKey)}
          </span>
        </Button>
      ))}
    </div>
  );
}
