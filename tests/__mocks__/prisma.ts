import { vi } from "vitest";
import { mockDeep, mockReset, DeepMockProxy } from "vitest-mock-extended";
import { PrismaClient } from "@prisma/client";

// Create a deep mock of PrismaClient
export const prismaMock = mockDeep<PrismaClient>();

// Named export for compatibility
export const prisma = prismaMock;

// Default export for direct imports
export default prismaMock;

// Type helper
export type MockPrismaClient = DeepMockProxy<PrismaClient>;

// Reset function for tests
export function resetPrismaMock() {
  mockReset(prismaMock);
}

// Factory functions for common entities
export function createMockUser(
  overrides: Partial<{
    id: string;
    email: string;
    name: string | null;
    role: "MEMBER" | "ADMIN";
    createdAt: Date;
    updatedAt: Date;
    emailVerified: Date | null;
    image: string | null;
  }> = {}
) {
  return {
    id: "user-1",
    email: "test@example.com",
    name: "Test User",
    role: "MEMBER" as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    emailVerified: null,
    image: null,
    ...overrides,
  };
}

export function createMockPatient(
  overrides: Partial<{
    id: string;
    name: string;
    roomNumber: string | null;
    floor: string | null;
    hospital: string;
    admissionDate: Date;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "patient-1",
    name: "Test Patient",
    roomNumber: "101",
    floor: "1",
    hospital: "Test Hospital",
    admissionDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockUserPatient(
  overrides: Partial<{
    id: string;
    userId: string;
    patientId: string;
    role: "OWNER" | "CAREGIVER" | "VIEWER";
    isPrimary: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "user-patient-1",
    userId: "user-1",
    patientId: "patient-1",
    role: "OWNER" as const,
    isPrimary: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockNote(
  overrides: Partial<{
    id: string;
    patientId: string;
    authorId: string;
    content: string;
    type: "TEXT" | "VOICE";
    audioUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "note-1",
    patientId: "patient-1",
    authorId: "user-1",
    content: "Test note content",
    type: "TEXT" as const,
    audioUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockMedication(
  overrides: Partial<{
    id: string;
    patientId: string;
    name: string;
    dosage: string;
    frequency: string;
    startDate: Date;
    endDate: Date | null;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "medication-1",
    patientId: "patient-1",
    name: "Test Medication",
    dosage: "100mg",
    frequency: "Twice daily",
    startDate: new Date(),
    endDate: null,
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockVitalSign(
  overrides: Partial<{
    id: string;
    patientId: string;
    type: "BLOOD_PRESSURE" | "TEMPERATURE" | "OXYGEN" | "HEART_RATE" | "PAIN_LEVEL";
    value: string;
    unit: string;
    recordedBy: string;
    recordedAt: Date;
    notes: string | null;
  }> = {}
) {
  return {
    id: "vital-1",
    patientId: "patient-1",
    type: "BLOOD_PRESSURE" as const,
    value: "120/80",
    unit: "mmHg",
    recordedBy: "user-1",
    recordedAt: new Date(),
    notes: null,
    ...overrides,
  };
}

export function createMockMedicalRound(
  overrides: Partial<{
    id: string;
    patientId: string;
    doctorName: string;
    specialty: string | null;
    notes: string;
    scheduledAt: Date | null;
    completedAt: Date | null;
    createdById: string;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "round-1",
    patientId: "patient-1",
    doctorName: "Dr. Smith",
    specialty: "Cardiology",
    notes: "Regular checkup",
    scheduledAt: null,
    completedAt: new Date(),
    createdById: "user-1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockQuestion(
  overrides: Partial<{
    id: string;
    patientId: string;
    content: string;
    category: string | null;
    priority: "LOW" | "MEDIUM" | "HIGH";
    status: "PENDING" | "ASKED" | "ANSWERED";
    answer: string | null;
    answeredById: string | null;
    answeredAt: Date | null;
    extractedByAI: boolean;
    createdById: string;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "question-1",
    patientId: "patient-1",
    content: "Test question?",
    category: null,
    priority: "MEDIUM" as const,
    status: "PENDING" as const,
    answer: null,
    answeredById: null,
    answeredAt: null,
    extractedByAI: false,
    createdById: "user-1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockVisitor(
  overrides: Partial<{
    id: string;
    patientId: string;
    name: string;
    relationship: string | null;
    visitedAt: Date;
    leftAt: Date | null;
    notes: string | null;
    loggedBy: string;
  }> = {}
) {
  return {
    id: "visitor-1",
    patientId: "patient-1",
    name: "John Visitor",
    relationship: "Friend",
    visitedAt: new Date(),
    leftAt: null,
    notes: null,
    loggedBy: "user-1",
    ...overrides,
  };
}

export function createMockFeatureFlags(
  overrides: Partial<{
    id: string;
    userId: string;
    isPremium: boolean;
    premiumUntil: Date | null;
    maxPatients: number;
    aiAutoExtract: boolean;
    aiChat: boolean;
    aiRecap: boolean;
    whatsappNotifications: boolean;
    multiPatient: boolean;
    unlimitedMembers: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "feature-flags-1",
    userId: "user-1",
    isPremium: false,
    premiumUntil: null,
    maxPatients: 1,
    aiAutoExtract: false,
    aiChat: false,
    aiRecap: false,
    whatsappNotifications: false,
    multiPatient: false,
    unlimitedMembers: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockNotification(
  overrides: Partial<{
    id: string;
    patientId: string;
    type: "ROUND_REMINDER" | "MEDICATION_REMINDER" | "GENERAL";
    title: string;
    body: string;
    status: "PENDING" | "SENT" | "FAILED";
    scheduledFor: Date | null;
    sentAt: Date | null;
    failedAt: Date | null;
    errorMessage: string | null;
    referenceId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "notification-1",
    patientId: "patient-1",
    type: "GENERAL" as const,
    title: "Test Notification",
    body: "Test notification body",
    status: "PENDING" as const,
    scheduledFor: null,
    sentAt: null,
    failedAt: null,
    errorMessage: null,
    referenceId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockMedicationLog(
  overrides: Partial<{
    id: string;
    medicationId: string;
    administeredBy: string;
    administeredAt: Date;
    notes: string | null;
  }> = {}
) {
  return {
    id: "medication-log-1",
    medicationId: "medication-1",
    administeredBy: "user-1",
    administeredAt: new Date(),
    notes: null,
    ...overrides,
  };
}

export function createMockWhitelistEntry(
  overrides: Partial<{
    id: string;
    email: string;
    approved: boolean;
    approvedBy: string | null;
    approvedAt: Date | null;
    createdAt: Date;
  }> = {}
) {
  return {
    id: "whitelist-1",
    email: "allowed@example.com",
    approved: true,
    approvedBy: null,
    approvedAt: null,
    createdAt: new Date(),
    ...overrides,
  };
}

export function createMockNotificationSettings(
  overrides: Partial<{
    id: string;
    patientId: string;
    enabled: boolean;
    roundReminderMinutes: number;
  }> = {}
) {
  return {
    id: "notification-settings-1",
    patientId: "patient-1",
    enabled: true,
    roundReminderMinutes: 60,
    ...overrides,
  };
}
