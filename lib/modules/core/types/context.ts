import { User, UserPatient, Patient, PatientRole } from "@prisma/client";

/**
 * User context available after authentication
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: User["role"];
}

/**
 * Patient access context when a patientId is provided and validated
 */
export interface PatientAccess {
  patientId: string;
  role: PatientRole;
  isPrimary: boolean;
  patient: Patient;
}

/**
 * Context passed to all commands
 */
export interface CommandContext {
  user: AuthenticatedUser | null;
  patientAccess: PatientAccess | null;
}

/**
 * Context for commands that require authentication
 */
export interface AuthenticatedContext extends CommandContext {
  user: AuthenticatedUser;
}

/**
 * Context for commands that require patient access
 */
export interface PatientContext extends AuthenticatedContext {
  patientAccess: PatientAccess;
}
