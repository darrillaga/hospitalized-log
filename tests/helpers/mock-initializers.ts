import { vi } from "vitest";
import {
  prismaMock,
  resetPrismaMock,
  createMockUser,
  createMockPatient,
  createMockUserPatient,
  createMockFeatureFlags,
} from "../__mocks__/prisma";
import { setMockSession, clearMockSession } from "../__mocks__/next-auth";
import { resetOpenAIMock, setOpenAIMockConfig } from "../__mocks__/openai";
import { resetWhatsAppMock, setWhatsAppMockConfig } from "../__mocks__/whatsapp";
import {
  testUser,
  adminUser,
  premiumUser,
  defaultFeatureFlags,
  premiumFeatureFlags,
  adminFeatureFlags,
  aiEnabledFeatureFlags,
} from "../fixtures/users";
import { testPatient, ownerUserPatient } from "../fixtures/patients";

/**
 * Full reset for clean state - call this in beforeEach
 */
export function initializeApiTestMocks() {
  // Reset all mocks
  resetPrismaMock();
  clearMockSession();
  resetOpenAIMock();
  resetWhatsAppMock();
  vi.clearAllMocks();
}

/**
 * Initialize mocks for an authenticated user with patient access
 */
export function initializeAuthenticatedUserMocks(
  userId = "user-1",
  patientId = "patient-1",
  role: "OWNER" | "CAREGIVER" | "VIEWER" = "OWNER"
) {
  initializeApiTestMocks();

  const user = createMockUser({ id: userId, email: `${userId}@example.com` });
  const patient = createMockPatient({ id: patientId });
  const userPatient = createMockUserPatient({
    userId,
    patientId,
    role,
    isPrimary: true,
  });

  // Set session
  setMockSession({ userId: user.id, email: user.email, name: user.name || undefined });

  // Setup user lookup
  prismaMock.user.findUnique.mockResolvedValue(user);

  // Setup patient access validation
  prismaMock.userPatient.findUnique.mockResolvedValue({
    ...userPatient,
    patient,
  } as typeof userPatient & { patient: typeof patient });

  // Setup feature flags
  prismaMock.featureFlag.findUnique.mockResolvedValue(
    createMockFeatureFlags({ userId })
  );

  return { user, patient, userPatient };
}

/**
 * Initialize mocks for an admin user
 */
export function initializeAdminMocks(adminEmail = "admin@example.com") {
  initializeApiTestMocks();

  const admin = createMockUser({
    id: "admin-1",
    email: adminEmail,
    name: "Admin User",
    role: "ADMIN",
  });

  // Set session
  setMockSession({ userId: admin.id, email: admin.email, name: admin.name || undefined });

  // Setup user lookup
  prismaMock.user.findUnique.mockResolvedValue(admin);

  // Setup feature flags
  prismaMock.featureFlag.findUnique.mockResolvedValue(adminFeatureFlags);

  return { admin };
}

/**
 * Initialize mocks for a premium user with AI features enabled
 */
export function initializePremiumUserMocks(
  userId = "premium-1",
  patientId = "patient-1"
) {
  initializeApiTestMocks();

  const user = createMockUser({
    id: userId,
    email: `${userId}@example.com`,
    name: "Premium User",
  });
  const patient = createMockPatient({ id: patientId });
  const userPatient = createMockUserPatient({
    userId,
    patientId,
    role: "OWNER",
    isPrimary: true,
  });

  // Set session
  setMockSession({ userId: user.id, email: user.email, name: user.name || undefined });

  // Setup user lookup
  prismaMock.user.findUnique.mockResolvedValue(user);

  // Setup patient access validation
  prismaMock.userPatient.findUnique.mockResolvedValue({
    ...userPatient,
    patient,
  } as typeof userPatient & { patient: typeof patient });

  // Setup premium feature flags
  prismaMock.featureFlag.findUnique.mockResolvedValue(
    createMockFeatureFlags({
      userId,
      isPremium: true,
      aiAutoExtract: true,
      aiChat: true,
      aiRecap: true,
      whatsappNotifications: true,
      multiPatient: true,
      maxPatients: 10,
    })
  );

  return { user, patient, userPatient };
}

/**
 * Initialize mocks for unauthenticated state (401 tests)
 */
export function initializeUnauthenticatedMocks() {
  initializeApiTestMocks();
  clearMockSession();
  prismaMock.user.findUnique.mockResolvedValue(null);
}

/**
 * Initialize mocks for webhook testing
 */
export function initializeWebhookMocks() {
  initializeApiTestMocks();

  // Setup environment variables
  process.env.WHATSAPP_VERIFY_TOKEN = "test-verify-token";
  process.env.WHATSAPP_PHONE_NUMBER_ID = "123456789";
  process.env.WHATSAPP_ACCESS_TOKEN = "test-access-token";
  process.env.CRON_SECRET = "test-cron-secret";
}

/**
 * Initialize mocks for a user with only AI features enabled (not full premium)
 */
export function initializeAIEnabledUserMocks(
  userId = "user-1",
  patientId = "patient-1"
) {
  const result = initializeAuthenticatedUserMocks(userId, patientId, "OWNER");

  // Override with AI-enabled feature flags
  prismaMock.featureFlag.findUnique.mockResolvedValue(
    createMockFeatureFlags({
      userId,
      isPremium: false,
      aiAutoExtract: true,
      aiChat: true,
      aiRecap: true,
      whatsappNotifications: false,
      multiPatient: false,
      maxPatients: 1,
    })
  );

  return result;
}

/**
 * Initialize mocks for a viewer (read-only) user
 */
export function initializeViewerUserMocks(
  userId = "viewer-1",
  patientId = "patient-1"
) {
  return initializeAuthenticatedUserMocks(userId, patientId, "VIEWER");
}

/**
 * Initialize mocks for a caregiver user
 */
export function initializeCaregiverUserMocks(
  userId = "caregiver-1",
  patientId = "patient-1"
) {
  return initializeAuthenticatedUserMocks(userId, patientId, "CAREGIVER");
}

/**
 * Helper to setup common patient data for tests
 */
export function setupPatientData(patientId = "patient-1") {
  const patient = createMockPatient({ id: patientId });
  prismaMock.patient.findUnique.mockResolvedValue(patient);
  return patient;
}

/**
 * Helper to setup user without patient access (for 403 tests)
 */
export function initializeUserWithoutPatientAccess(
  userId = "user-no-access",
  patientId = "patient-1"
) {
  initializeApiTestMocks();

  const user = createMockUser({ id: userId, email: `${userId}@example.com` });

  // Set session
  setMockSession({ userId: user.id, email: user.email, name: user.name || undefined });

  // Setup user lookup
  prismaMock.user.findUnique.mockResolvedValue(user);

  // Return null for patient access (no relationship)
  prismaMock.userPatient.findUnique.mockResolvedValue(null);

  // Setup feature flags
  prismaMock.featureFlag.findUnique.mockResolvedValue(
    createMockFeatureFlags({ userId })
  );

  return { user };
}
