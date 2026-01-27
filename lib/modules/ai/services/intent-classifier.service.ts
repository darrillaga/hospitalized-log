import { generateChatCompletion } from "@/lib/ai/openai";

export type IntentType = "question" | "action";

/**
 * Lightweight AI classifier to determine if a user message is asking
 * for information (question) or requesting a data modification (action).
 */
export async function classifyIntent(message: string): Promise<IntentType> {
  const response = await generateChatCompletion(
    [
      {
        role: "system",
        content:
          "Classify the user message as 'question' (asking for information, querying data) or 'action' (requesting data creation, modification, logging, scheduling, or recording). Respond with exactly one word: question or action.",
      },
      { role: "user", content: message },
    ],
    {
      model: "gpt-4o-mini",
      temperature: 0,
      maxTokens: 10,
    }
  );

  const normalized = (response ?? "").trim().toLowerCase();
  if (normalized === "action") return "action";
  return "question";
}
