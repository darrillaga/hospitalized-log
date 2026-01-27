import { z } from "zod";

export const getTimelineSchema = z.object({
  patientId: z.string({ error: "patientId is required" }).min(1, "patientId is required"),
  type: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(200).default(50),
});

export type GetTimelineInput = z.infer<typeof getTimelineSchema>;

export interface TimelineEvent {
  id: string;
  type: "note" | "round" | "medication" | "vital" | "visitor" | "question";
  title: string;
  description: string;
  timestamp: string;
  author?: {
    name: string | null;
    image: string | null;
  };
  metadata?: Record<string, string>;
  isVoice?: boolean;
}
