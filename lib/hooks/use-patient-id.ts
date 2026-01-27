"use client";

import { usePathname } from "next/navigation";
import { useCurrentPatient } from "@/components/providers/patient-provider";

/**
 * Hook to get the current patient ID from the URL or context
 * Use this in patient-scoped pages
 */
export function usePatientId() {
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  // Extract patientId from URL if in patient-scoped route
  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  // Get patient from context for additional info
  let patient = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { patient: contextPatient } = useCurrentPatient();
    patient = contextPatient;
  } catch {
    // PatientProvider might not be available
  }

  // Helper to build patient-scoped URLs
  const getPatientHref = (path: string) => {
    if (patientId) {
      return `/${locale}/p/${patientId}${path}`;
    }
    return `/${locale}${path}`;
  };

  return {
    patientId,
    patient,
    locale,
    getPatientHref,
    isPatientRoute: !!patientIdMatch,
  };
}
