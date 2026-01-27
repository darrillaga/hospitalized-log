import { prisma } from "@/lib/db";
import { FeatureFlag } from "@prisma/client";

export type FeatureName =
  | "aiChat"
  | "aiAutoExtract"
  | "aiRecap"
  | "aiMedicationAnalysis"
  | "whatsappNotifications"
  | "multiPatient"
  | "unlimitedMembers";

export interface FeatureLimits {
  maxPatients: number;
  maxMembersPerPatient: number;
  dataRetentionDays: number;
}

export interface UserFeatures {
  flags: Partial<Record<FeatureName, boolean>>;
  limits: FeatureLimits;
  isPremium: boolean;
  premiumUntil: Date | null;
}

const FREE_TIER_LIMITS: FeatureLimits = {
  maxPatients: 1,
  maxMembersPerPatient: 10,
  dataRetentionDays: 90,
};

const PREMIUM_LIMITS: FeatureLimits = {
  maxPatients: 10,
  maxMembersPerPatient: 100,
  dataRetentionDays: 365 * 5, // 5 years
};

/**
 * Get or create feature flags for a user
 */
export async function getFeatureFlags(userId: string): Promise<FeatureFlag | null> {
  const flags = await prisma.featureFlag.findUnique({
    where: { userId },
  });

  return flags;
}

/**
 * Get user's enabled features and limits
 */
export async function getUserFeatures(userId: string): Promise<UserFeatures> {
  const flags = await getFeatureFlags(userId);

  if (!flags) {
    return {
      flags: {},
      limits: FREE_TIER_LIMITS,
      isPremium: false,
      premiumUntil: null,
    };
  }

  // Check if premium is still valid
  const now = new Date();
  const isPremiumValid = flags.isPremium && (!flags.premiumUntil || flags.premiumUntil > now);

  return {
    flags: {
      aiChat: flags.aiChat,
      aiAutoExtract: flags.aiAutoExtract,
      aiRecap: flags.aiRecap,
      aiMedicationAnalysis: flags.aiMedicationAnalysis,
      whatsappNotifications: flags.whatsappNotifications,
      multiPatient: flags.multiPatient,
      unlimitedMembers: flags.unlimitedMembers,
    },
    limits: isPremiumValid
      ? {
          maxPatients: flags.maxPatients || PREMIUM_LIMITS.maxPatients,
          maxMembersPerPatient: flags.unlimitedMembers
            ? PREMIUM_LIMITS.maxMembersPerPatient
            : FREE_TIER_LIMITS.maxMembersPerPatient,
          dataRetentionDays: PREMIUM_LIMITS.dataRetentionDays,
        }
      : {
          maxPatients: Math.min(flags.maxPatients || 1, FREE_TIER_LIMITS.maxPatients),
          maxMembersPerPatient: FREE_TIER_LIMITS.maxMembersPerPatient,
          dataRetentionDays: FREE_TIER_LIMITS.dataRetentionDays,
        },
    isPremium: isPremiumValid,
    premiumUntil: flags.premiumUntil,
  };
}

/**
 * Check if a user has access to a specific feature
 */
export async function hasFeature(userId: string, feature: FeatureName): Promise<boolean> {
  const userFeatures = await getUserFeatures(userId);
  return userFeatures.flags[feature] === true;
}

/**
 * Check if user can add more patients
 */
export async function canAddPatient(userId: string): Promise<{
  canAdd: boolean;
  currentCount: number;
  maxAllowed: number;
}> {
  const userFeatures = await getUserFeatures(userId);

  const currentCount = await prisma.userPatient.count({
    where: {
      userId,
      role: "OWNER",
    },
  });

  return {
    canAdd: currentCount < userFeatures.limits.maxPatients,
    currentCount,
    maxAllowed: userFeatures.limits.maxPatients,
  };
}

/**
 * Check if a patient can add more members
 */
export async function canAddMember(
  userId: string,
  patientId: string
): Promise<{
  canAdd: boolean;
  currentCount: number;
  maxAllowed: number;
}> {
  const userFeatures = await getUserFeatures(userId);

  const currentCount = await prisma.userPatient.count({
    where: { patientId },
  });

  return {
    canAdd: currentCount < userFeatures.limits.maxMembersPerPatient,
    currentCount,
    maxAllowed: userFeatures.limits.maxMembersPerPatient,
  };
}

/**
 * Set a feature flag for a user (admin only)
 */
export async function setFeatureFlag(
  userId: string,
  feature: FeatureName,
  enabled: boolean
): Promise<FeatureFlag> {
  const flags = await prisma.featureFlag.upsert({
    where: { userId },
    update: { [feature]: enabled },
    create: {
      userId,
      [feature]: enabled,
    },
  });

  return flags;
}

/**
 * Set premium status for a user (admin only)
 */
export async function setPremiumStatus(
  userId: string,
  isPremium: boolean,
  premiumUntil?: Date
): Promise<FeatureFlag> {
  const flags = await prisma.featureFlag.upsert({
    where: { userId },
    update: {
      isPremium,
      premiumUntil: premiumUntil || null,
      // Enable all premium features when upgrading
      ...(isPremium
        ? {
            aiChat: true,
            aiAutoExtract: true,
            aiRecap: true,
            aiMedicationAnalysis: true,
            whatsappNotifications: true,
            multiPatient: true,
            maxPatients: PREMIUM_LIMITS.maxPatients,
          }
        : {}),
    },
    create: {
      userId,
      isPremium,
      premiumUntil: premiumUntil || null,
      aiChat: isPremium,
      aiAutoExtract: isPremium,
      aiRecap: isPremium,
      aiMedicationAnalysis: isPremium,
      whatsappNotifications: isPremium,
      multiPatient: isPremium,
      maxPatients: isPremium ? PREMIUM_LIMITS.maxPatients : FREE_TIER_LIMITS.maxPatients,
    },
  });

  return flags;
}

/**
 * Get all premium feature descriptions for upgrade prompts
 */
export function getPremiumFeatureDescriptions(): Record<
  FeatureName,
  { title: string; description: string }
> {
  return {
    aiChat: {
      title: "Asistente IA",
      description: "Pregunta sobre el paciente y recibe respuestas basadas en los registros",
    },
    aiAutoExtract: {
      title: "Preguntas Automaticas",
      description: "Extrae automaticamente preguntas importantes de tus notas",
    },
    aiRecap: {
      title: "Resumen Diario",
      description: "Recibe resumenes diarios generados por IA",
    },
    whatsappNotifications: {
      title: "Notificaciones WhatsApp",
      description: "Recibe recordatorios de rondas medicas por WhatsApp",
    },
    multiPatient: {
      title: "Multiples Pacientes",
      description: "Gestiona el cuidado de mas de un paciente",
    },
    unlimitedMembers: {
      title: "Miembros Ilimitados",
      description: "Invita a mas de 10 familiares por paciente",
    },
    aiMedicationAnalysis: {
      title: "Análisis de Medicamentos con IA",
      description: "Analiza fotos de medicamentos para identificarlos y verificar interacciones",
    },
  };
}
