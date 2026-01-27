import { vi } from "vitest";

// Configuration state
interface OpenAIMockConfig {
  shouldFail: boolean;
  errorMessage: string;
  chatResponse: string;
  extractedQuestions: Array<{ content: string; priority: string; category: string }>;
  recapResponse: string;
}

let mockConfig: OpenAIMockConfig = {
  shouldFail: false,
  errorMessage: "OpenAI API error",
  chatResponse: "This is a mock AI response.",
  extractedQuestions: [
    { content: "What is the prognosis?", priority: "HIGH", category: "Medical" },
  ],
  recapResponse: "Today was a productive day. The patient showed improvement.",
};

/**
 * Configure OpenAI mock behavior
 */
export function setOpenAIMockConfig(config: Partial<OpenAIMockConfig>) {
  mockConfig = { ...mockConfig, ...config };
}

/**
 * Reset OpenAI mock to default state
 */
export function resetOpenAIMock() {
  mockConfig = {
    shouldFail: false,
    errorMessage: "OpenAI API error",
    chatResponse: "This is a mock AI response.",
    extractedQuestions: [
      { content: "What is the prognosis?", priority: "HIGH", category: "Medical" },
    ],
    recapResponse: "Today was a productive day. The patient showed improvement.",
  };
}

/**
 * Get current mock config
 */
export function getOpenAIMockConfig() {
  return { ...mockConfig };
}

// Mock chat completion response
function createChatCompletion(content: string) {
  return {
    id: "mock-chat-completion-id",
    object: "chat.completion",
    created: Date.now(),
    model: "gpt-4",
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content,
        },
        finish_reason: "stop",
      },
    ],
    usage: {
      prompt_tokens: 100,
      completion_tokens: 50,
      total_tokens: 150,
    },
  };
}

// Mock OpenAI class
export class OpenAI {
  apiKey: string;
  chat: {
    completions: {
      create: ReturnType<typeof vi.fn>;
    };
  };

  constructor(config: { apiKey?: string } = {}) {
    this.apiKey = config.apiKey || "mock-api-key";

    this.chat = {
      completions: {
        create: vi
          .fn()
          .mockImplementation(
            async (params: { messages: Array<{ role: string; content: string }> }) => {
              if (mockConfig.shouldFail) {
                throw new Error(mockConfig.errorMessage);
              }

              // Detect the type of request based on messages
              const lastMessage = params.messages[params.messages.length - 1];
              const systemMessage = params.messages.find((m) => m.role === "system");

              // Check for question extraction request
              if (
                systemMessage?.content?.includes("extract questions") ||
                lastMessage?.content?.includes("extract questions")
              ) {
                return createChatCompletion(JSON.stringify(mockConfig.extractedQuestions));
              }

              // Check for recap request
              if (
                systemMessage?.content?.includes("recap") ||
                systemMessage?.content?.includes("summary") ||
                lastMessage?.content?.includes("recap")
              ) {
                return createChatCompletion(mockConfig.recapResponse);
              }

              // Default chat response
              return createChatCompletion(mockConfig.chatResponse);
            }
          ),
      },
    };
  }
}

// Default export
export default OpenAI;
