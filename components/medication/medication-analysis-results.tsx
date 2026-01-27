"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";
import type { MedicationAnalysisResult } from "@/lib/ai/openai";

interface MedicationAnalysisResultsProps {
  analysis: MedicationAnalysisResult;
  onApplySuggestions: (suggestions: {
    name: string;
    dosage: string;
    frequency: string;
  }) => void;
}

export function MedicationAnalysisResults({
  analysis,
  onApplySuggestions,
}: MedicationAnalysisResultsProps) {
  const t = useTranslations("Medications");

  const confidenceConfig = {
    high: { label: t("confidenceHigh"), variant: "default" as const, icon: CheckCircle2 },
    medium: { label: t("confidenceMedium"), variant: "secondary" as const, icon: Info },
    low: { label: t("confidenceLow"), variant: "destructive" as const, icon: AlertTriangle },
  };

  const severityColors = {
    low: "border-yellow-300 bg-yellow-50 text-yellow-800 dark:border-yellow-700 dark:bg-yellow-950 dark:text-yellow-200",
    moderate: "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-700 dark:bg-orange-950 dark:text-orange-200",
    severe: "border-red-300 bg-red-50 text-red-800 dark:border-red-700 dark:bg-red-950 dark:text-red-200",
  };

  const conf = confidenceConfig[analysis.confidence];
  const ConfIcon = conf.icon;

  return (
    <div className="space-y-3 rounded-lg border p-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">{t("analysisResult")}</h4>
        <Badge variant={conf.variant}>
          <ConfIcon className="mr-1 h-3 w-3" />
          {conf.label}
        </Badge>
      </div>

      {analysis.rawDescription && (
        <p className="text-sm text-muted-foreground">{analysis.rawDescription}</p>
      )}

      <Button
        type="button"
        size="sm"
        onClick={() => onApplySuggestions(analysis.suggestions)}
        className="w-full"
      >
        <Sparkles className="mr-2 h-4 w-4" />
        {t("applySuggestions")}
      </Button>

      {analysis.interactions.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-xs font-medium">{t("interactions")}</h5>
          {analysis.interactions.map((interaction, i) => (
            <div
              key={i}
              className={`rounded-md border p-2 text-xs ${severityColors[interaction.severity]}`}
            >
              <span className="font-medium">{interaction.medicationName}</span>
              {" - "}
              {interaction.description}
            </div>
          ))}
        </div>
      )}

      {analysis.warnings.length > 0 && (
        <div className="space-y-1">
          <h5 className="text-xs font-medium">{t("warnings")}</h5>
          {analysis.warnings.map((warning, i) => (
            <div
              key={i}
              className="flex items-start gap-1.5 text-xs text-muted-foreground"
            >
              <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0 text-yellow-500" />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
