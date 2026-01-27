import { z } from "zod";

// Whitelist schemas
export const listWhitelistSchema = z.object({});

export const createWhitelistSchema = z.object({
  email: z.string().email(),
});

export const deleteWhitelistSchema = z.object({
  id: z.string().min(1),
});

// Feature flag schemas
export const listFeatureFlagsSchema = z.object({});

export const updateFeatureFlagsSchema = z.object({
  userId: z.string().min(1),
  isPremium: z.boolean().optional(),
  premiumUntil: z.string().datetime().nullable().optional(),
  maxPatients: z.number().min(1).max(100).optional(),
  aiChat: z.boolean().optional(),
  aiAutoExtract: z.boolean().optional(),
  aiRecap: z.boolean().optional(),
  whatsappNotifications: z.boolean().optional(),
  multiPatient: z.boolean().optional(),
  unlimitedMembers: z.boolean().optional(),
  aiMedicationAnalysis: z.boolean().optional(),
});

export type ListWhitelistInput = z.infer<typeof listWhitelistSchema>;
export type CreateWhitelistInput = z.infer<typeof createWhitelistSchema>;
export type DeleteWhitelistInput = z.infer<typeof deleteWhitelistSchema>;
export type ListFeatureFlagsInput = z.infer<typeof listFeatureFlagsSchema>;
export type UpdateFeatureFlagsInput = z.infer<typeof updateFeatureFlagsSchema>;
