"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, ChevronsUpDown, Plus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { usePatient, type PatientWithRole } from "@/components/providers/patient-provider";

interface PatientSelectorProps {
  className?: string;
  variant?: "default" | "compact";
}

export function PatientSelector({ className, variant = "default" }: PatientSelectorProps) {
  const pathname = usePathname();
  const router = useRouter();
  const locale = pathname.split("/")[1] ?? "es";
  const t = useTranslations("Patients");

  const { currentPatient, patients, canCreate } = usePatient();
  const [open, setOpen] = useState(false);

  // Extract current patientId from URL if we're in a patient-scoped route
  const patientIdFromUrl = pathname.match(/\/p\/([^/]+)/)?.[1];

  // Determine which patient is selected (from context or URL)
  const selectedPatient = currentPatient ?? patients.find((p) => p.id === patientIdFromUrl);

  const handleSelectPatient = (patient: PatientWithRole) => {
    setOpen(false);

    // If we're in a patient-scoped route, replace the patientId
    if (patientIdFromUrl) {
      const newPath = pathname.replace(`/p/${patientIdFromUrl}`, `/p/${patient.id}`);
      router.push(newPath);
    } else {
      // Navigate to the patient's dashboard
      router.push(`/${locale}/p/${patient.id}/dashboard`);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (patients.length === 0) {
    return (
      <Button variant="outline" size="sm" asChild className={className}>
        <Link href={`/${locale}/patients/new`}>
          <Plus className="mr-2 h-4 w-4" />
          {t("addPatient")}
        </Link>
      </Button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "justify-between",
            className,
            variant === "compact" ? "w-[180px]" : "w-full"
          )}
        >
          {selectedPatient ? (
            <div className="flex items-center gap-2 truncate">
              <Avatar className="h-5 w-5">
                <AvatarFallback className="text-[10px]">
                  {getInitials(selectedPatient.name)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate">{selectedPatient.name}</span>
            </div>
          ) : (
            <span className="text-muted-foreground">{t("selectPatient")}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[250px] p-0" align="start">
        <Command>
          <CommandInput placeholder={t("selectPatient")} />
          <CommandList>
            <CommandEmpty>No se encontraron pacientes.</CommandEmpty>
            <CommandGroup heading={t("currentPatient")}>
              {patients.map((patient) => (
                <CommandItem
                  key={patient.id}
                  value={patient.name}
                  onSelect={() => handleSelectPatient(patient)}
                  className="cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-[10px]">
                        {getInitials(patient.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="text-sm">{patient.name}</span>
                      <span className="text-xs text-muted-foreground">{patient.hospital}</span>
                    </div>
                  </div>
                  <Check
                    className={cn(
                      "ml-auto h-4 w-4",
                      selectedPatient?.id === patient.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup>
              <CommandItem asChild>
                <Link
                  href={`/${locale}/patients`}
                  className="flex cursor-pointer items-center gap-2"
                  onClick={() => setOpen(false)}
                >
                  <Users className="h-4 w-4" />
                  {t("viewAll")}
                </Link>
              </CommandItem>
              {canCreate && (
                <CommandItem asChild>
                  <Link
                    href={`/${locale}/patients/new`}
                    className="flex cursor-pointer items-center gap-2"
                    onClick={() => setOpen(false)}
                  >
                    <Plus className="h-4 w-4" />
                    {t("addPatient")}
                  </Link>
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
