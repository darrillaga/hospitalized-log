"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { PatientRole } from "@prisma/client";

export interface PatientWithRole {
  id: string;
  name: string;
  roomNumber: string | null;
  floor: string | null;
  hospital: string;
  admissionDate: string;
  createdAt: string;
  updatedAt: string;
  role: PatientRole;
  isPrimary: boolean;
}

interface PatientContextValue {
  // Current patient (from URL parameter)
  currentPatient: PatientWithRole | null;
  setCurrentPatient: (patient: PatientWithRole | null) => void;

  // All patients the user has access to
  patients: PatientWithRole[];
  setPatients: (patients: PatientWithRole[]) => void;

  // Patient limits
  canCreate: boolean;
  maxPatients: number;
  currentCount: number;

  // Loading state
  isLoading: boolean;

  // Refresh patients from API
  refreshPatients: () => Promise<void>;
}

const PatientContext = createContext<PatientContextValue | null>(null);

interface PatientProviderProps {
  children: ReactNode;
  initialPatient?: PatientWithRole | null;
  initialPatients?: PatientWithRole[];
}

export function PatientProvider({
  children,
  initialPatient = null,
  initialPatients = [],
}: PatientProviderProps) {
  const [currentPatient, setCurrentPatient] = useState<PatientWithRole | null>(initialPatient);
  const [patients, setPatients] = useState<PatientWithRole[]>(initialPatients);
  const [canCreate, setCanCreate] = useState(true);
  const [maxPatients, setMaxPatients] = useState(1);
  const [currentCount, setCurrentCount] = useState(0);
  const [isLoading, setIsLoading] = useState(initialPatients.length === 0);

  const refreshPatients = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/patients");
      if (response.ok) {
        const data = await response.json();
        setPatients(data.patients);
        setCanCreate(data.canCreate);
        setMaxPatients(data.maxPatients);
        setCurrentCount(data.currentCount);

        // Update current patient if it's in the list
        if (currentPatient) {
          const updated = data.patients.find(
            (p: PatientWithRole) => p.id === currentPatient.id
          );
          if (updated) {
            setCurrentPatient(updated);
          }
        }
      }
    } catch (error) {
      console.error("Failed to refresh patients:", error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPatient]);

  // Load patients on mount if not provided
  useEffect(() => {
    if (initialPatients.length === 0) {
      refreshPatients();
    }
  }, [initialPatients.length, refreshPatients]);

  return (
    <PatientContext.Provider
      value={{
        currentPatient,
        setCurrentPatient,
        patients,
        setPatients,
        canCreate,
        maxPatients,
        currentCount,
        isLoading,
        refreshPatients,
      }}
    >
      {children}
    </PatientContext.Provider>
  );
}

export function usePatient() {
  const context = useContext(PatientContext);
  if (!context) {
    throw new Error("usePatient must be used within a PatientProvider");
  }
  return context;
}

export function useCurrentPatient() {
  const { currentPatient, isLoading } = usePatient();
  return { patient: currentPatient, isLoading };
}

export function usePatients() {
  const { patients, isLoading, refreshPatients, canCreate, maxPatients, currentCount } =
    usePatient();
  return { patients, isLoading, refreshPatients, canCreate, maxPatients, currentCount };
}
