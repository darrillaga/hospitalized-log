"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { PatientCard } from "@/components/patient/patient-card";
import { usePatients } from "@/components/providers/patient-provider";
import { Plus, Users, AlertCircle } from "lucide-react";

export default function PatientsPage() {
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";
  const t = useTranslations("Patients");
  const tCommon = useTranslations("Common");

  const { patients, isLoading, refreshPatients, canCreate, maxPatients, currentCount } =
    usePatients();
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    refreshPatients();
  }, [refreshPatients]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshPatients();
    setIsRefreshing(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
            {isRefreshing ? tCommon("loading") : t("refresh")}
          </Button>
          {canCreate ? (
            <Button asChild>
              <Link href={`/${locale}/patients/new`}>
                <Plus className="mr-2 h-4 w-4" />
                {t("addPatient")}
              </Link>
            </Button>
          ) : (
            <Button disabled>
              <Plus className="mr-2 h-4 w-4" />
              {t("addPatient")}
            </Button>
          )}
        </div>
      </div>

      {/* Patient Limit Info */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">
                  {t("patientCount", { current: currentCount, max: maxPatients })}
                </p>
                <p className="text-xs text-muted-foreground">{t("patientLimitHelp")}</p>
              </div>
            </div>
            <div className="w-24">
              <Progress value={(currentCount / maxPatients) * 100} />
            </div>
          </div>
          {!canCreate && (
            <div className="mt-3 flex items-center gap-2 rounded-md bg-yellow-50 p-2 text-sm text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-200">
              <AlertCircle className="h-4 w-4" />
              <span>{t("limitReached")}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Patient List */}
      {patients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">{t("noPatients")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("noPatientsHelp")}</p>
            {canCreate && (
              <Button asChild className="mt-4">
                <Link href={`/${locale}/patients/new`}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("addFirstPatient")}
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {patients.map((patient) => (
            <PatientCard key={patient.id} patient={patient} />
          ))}
        </div>
      )}
    </div>
  );
}
