"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, MapPin, Calendar, Star, ArrowRight } from "lucide-react";
import { type PatientWithRole } from "@/components/providers/patient-provider";
import { cn } from "@/lib/utils";

interface PatientCardProps {
  patient: PatientWithRole;
  showActions?: boolean;
}

const roleTranslationKeys: Record<string, "roleOwner" | "roleCaregiver" | "roleViewer"> = {
  OWNER: "roleOwner",
  CAREGIVER: "roleCaregiver",
  VIEWER: "roleViewer",
};

const roleBadgeVariants: Record<string, "default" | "secondary" | "outline"> = {
  OWNER: "default",
  CAREGIVER: "secondary",
  VIEWER: "outline",
};

export function PatientCard({ patient, showActions = true }: PatientCardProps) {
  const t = useTranslations("Members");
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  const admissionDate = new Date(patient.admissionDate);
  const daysHospitalized = Math.floor(
    (Date.now() - admissionDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <Card
      className={cn(
        "relative transition-shadow hover:shadow-md",
        patient.isPrimary && "ring-2 ring-primary/20"
      )}
    >
      {patient.isPrimary && (
        <div className="absolute right-3 top-3">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
        </div>
      )}
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{patient.name}</CardTitle>
            <Badge variant={roleBadgeVariants[patient.role]} className="mt-1">
              {patient.role in roleTranslationKeys
                ? t(roleTranslationKeys[patient.role]!)
                : patient.role}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Building2 className="h-4 w-4" />
          <span>{patient.hospital}</span>
        </div>

        {(patient.roomNumber || patient.floor) && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4" />
            <span>
              {patient.floor && `Piso ${patient.floor}`}
              {patient.floor && patient.roomNumber && " - "}
              {patient.roomNumber && `Hab. ${patient.roomNumber}`}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>
            {daysHospitalized} {daysHospitalized === 1 ? "dia" : "dias"} hospitalizado
          </span>
        </div>

        <div className="text-xs text-muted-foreground">
          Ingreso:{" "}
          {formatDistanceToNow(admissionDate, {
            addSuffix: true,
            locale: es,
          })}
        </div>

        {showActions && (
          <div className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href={`/${locale}/p/${patient.id}/dashboard`}>
                Ver paciente
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
