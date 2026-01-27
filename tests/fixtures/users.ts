import { createMockUser, createMockFeatureFlags } from "../__mocks__/prisma";

// Standard test user
export const testUser = createMockUser({
  id: "user-1",
  email: "test@example.com",
  name: "Test User",
  role: "MEMBER",
});

// Admin user
export const adminUser = createMockUser({
  id: "admin-1",
  email: "admin@example.com",
  name: "Admin User",
  role: "ADMIN",
});

// Premium user
export const premiumUser = createMockUser({
  id: "premium-1",
  email: "premium@example.com",
  name: "Premium User",
  role: "MEMBER",
});

// Secondary user (for multi-user tests)
export const secondaryUser = createMockUser({
  id: "user-2",
  email: "secondary@example.com",
  name: "Secondary User",
  role: "MEMBER",
});

// Viewer user (limited permissions)
export const viewerUser = createMockUser({
  id: "viewer-1",
  email: "viewer@example.com",
  name: "Viewer User",
  role: "MEMBER",
});

// Feature flags configurations
export const defaultFeatureFlags = createMockFeatureFlags({
  userId: "user-1",
  isPremium: false,
  maxPatients: 1,
  aiAutoExtract: false,
  aiChat: false,
  aiRecap: false,
  whatsappNotifications: false,
  multiPatient: false,
  unlimitedMembers: false,
});

export const premiumFeatureFlags = createMockFeatureFlags({
  userId: "premium-1",
  isPremium: true,
  premiumUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
  maxPatients: 10,
  aiAutoExtract: true,
  aiChat: true,
  aiRecap: true,
  whatsappNotifications: true,
  multiPatient: true,
  unlimitedMembers: true,
});

export const adminFeatureFlags = createMockFeatureFlags({
  userId: "admin-1",
  isPremium: true,
  maxPatients: 999,
  aiAutoExtract: true,
  aiChat: true,
  aiRecap: true,
  whatsappNotifications: true,
  multiPatient: true,
  unlimitedMembers: true,
});

export const aiEnabledFeatureFlags = createMockFeatureFlags({
  userId: "user-1",
  isPremium: false,
  maxPatients: 1,
  aiAutoExtract: true,
  aiChat: true,
  aiRecap: true,
  whatsappNotifications: false,
  multiPatient: false,
  unlimitedMembers: false,
});
