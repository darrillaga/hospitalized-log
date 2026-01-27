"use client";

import { Crown, Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface UpgradePromptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature?: string;
  featureDescription?: string;
}

const premiumBenefits = [
  "Asistente IA para consultas sobre el paciente",
  "Resumen diario automatico",
  "Preguntas extraidas automaticamente",
  "Notificaciones por WhatsApp",
  "Hasta 10 pacientes",
  "Hasta 100 miembros por paciente",
  "Retencion de datos de 5 anos",
];

export function UpgradePrompt({
  open,
  onOpenChange,
  feature,
  featureDescription,
}: UpgradePromptProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-orange-500">
            <Crown className="h-6 w-6 text-white" />
          </div>
          <DialogTitle className="text-center">Actualiza a Premium</DialogTitle>
          <DialogDescription className="text-center">
            {feature ? (
              <>
                <Badge variant="secondary" className="mb-2">
                  <Sparkles className="mr-1 h-3 w-3" />
                  {feature}
                </Badge>
                <p>{featureDescription || "Esta funcion requiere una suscripcion premium."}</p>
              </>
            ) : (
              "Desbloquea todas las funciones premium para mejorar el cuidado de tu ser querido."
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          <p className="text-center text-sm font-medium">Con Premium obtienes:</p>
          <ul className="space-y-2">
            {premiumBenefits.map((benefit, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <Check className="h-4 w-4 shrink-0 text-green-500" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600">
            <Crown className="mr-2 h-4 w-4" />
            Obtener Premium
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>
            Quizas luego
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface UpgradeBannerProps {
  feature: string;
  description?: string;
  onUpgrade?: () => void;
}

export function UpgradeBanner({ feature, description, onUpgrade }: UpgradeBannerProps) {
  return (
    <div className="rounded-lg border border-yellow-200 bg-gradient-to-r from-yellow-50 to-orange-50 p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-orange-500">
          <Crown className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-yellow-900">{feature}</h3>
            <Badge variant="secondary" className="text-xs">
              Premium
            </Badge>
          </div>
          <p className="mt-1 text-sm text-yellow-800">
            {description || "Esta funcion requiere una suscripcion premium."}
          </p>
          <Button
            size="sm"
            className="mt-3 bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600"
            onClick={onUpgrade}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Actualizar ahora
          </Button>
        </div>
      </div>
    </div>
  );
}
