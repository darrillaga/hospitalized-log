import { z } from "zod";

// ==================== Input Schemas ====================

export const listMembersSchema = z.object({
  patientId: z.string().min(1, "patientId is required"),
});

export const addMemberSchema = z.object({
  patientId: z.string().min(1, "patientId is required"),
  email: z
    .string()
    .email("Invalid email")
    .transform((e) => e.toLowerCase()),
  role: z.enum(["CAREGIVER", "VIEWER"]),
});

export const updateMemberRoleSchema = z.object({
  patientId: z.string().min(1, "patientId is required"),
  memberId: z.string().min(1, "memberId is required"),
  role: z.enum(["CAREGIVER", "VIEWER"]),
});

export const removeMemberSchema = z.object({
  patientId: z.string().min(1, "patientId is required"),
  memberId: z.string().min(1, "memberId is required"),
});

export const searchUsersSchema = z.object({
  q: z.string().min(1, "Search query is required"),
  patientId: z.string().min(1, "patientId is required"),
});

// ==================== Input Types ====================

export type ListMembersInput = z.infer<typeof listMembersSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type RemoveMemberInput = z.infer<typeof removeMemberSchema>;
export type SearchUsersInput = z.infer<typeof searchUsersSchema>;

// ==================== Output Types ====================

export interface MemberOutput {
  id: string;
  userId: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
  createdAt: Date;
}

export interface AddMemberOutput extends MemberOutput {
  status: "active" | "invited";
}

export interface ListMembersOutput {
  members: MemberOutput[];
}

export interface SearchUserOutput {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}

export interface SearchUsersOutput {
  users: SearchUserOutput[];
}

export interface RemoveMemberOutput {
  success: boolean;
}
