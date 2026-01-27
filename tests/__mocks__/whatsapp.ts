import { vi } from "vitest";

// Configuration state
interface WhatsAppMockConfig {
  shouldFail: boolean;
  errorMessage: string;
  messageId: string;
}

let mockConfig: WhatsAppMockConfig = {
  shouldFail: false,
  errorMessage: "WhatsApp API error",
  messageId: "wamid.mock123456789",
};

/**
 * Configure WhatsApp mock behavior
 */
export function setWhatsAppMockConfig(config: Partial<WhatsAppMockConfig>) {
  mockConfig = { ...mockConfig, ...config };
}

/**
 * Reset WhatsApp mock to default state
 */
export function resetWhatsAppMock() {
  mockConfig = {
    shouldFail: false,
    errorMessage: "WhatsApp API error",
    messageId: "wamid.mock123456789",
  };
}

/**
 * Get current mock config
 */
export function getWhatsAppMockConfig() {
  return { ...mockConfig };
}

/**
 * Mock send text message function
 */
export const sendTextMessage = vi.fn().mockImplementation(async (to: string, body: string) => {
  if (mockConfig.shouldFail) {
    throw new Error(mockConfig.errorMessage);
  }
  return {
    messaging_product: "whatsapp",
    contacts: [{ input: to, wa_id: to }],
    messages: [{ id: mockConfig.messageId }],
  };
});

/**
 * Mock send template message function
 */
export const sendTemplateMessage = vi
  .fn()
  .mockImplementation(
    async (
      to: string,
      templateName: string,
      languageCode: string,
      components?: Array<{ type: string; parameters: Array<{ type: string; text: string }> }>
    ) => {
      if (mockConfig.shouldFail) {
        throw new Error(mockConfig.errorMessage);
      }
      return {
        messaging_product: "whatsapp",
        contacts: [{ input: to, wa_id: to }],
        messages: [{ id: mockConfig.messageId }],
      };
    }
  );

/**
 * Mock send round reminder function
 */
export const sendRoundReminder = vi
  .fn()
  .mockImplementation(
    async (phoneNumber: string, patientName: string, doctorName: string, scheduledTime: Date) => {
      if (mockConfig.shouldFail) {
        throw new Error(mockConfig.errorMessage);
      }
      return {
        messaging_product: "whatsapp",
        contacts: [{ input: phoneNumber, wa_id: phoneNumber }],
        messages: [{ id: mockConfig.messageId }],
      };
    }
  );

/**
 * Mock verify webhook function
 */
export const verifyWebhook = vi
  .fn()
  .mockImplementation((mode: string, token: string, challenge: string) => {
    if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
      return challenge;
    }
    return null;
  });

/**
 * Mock process incoming message function
 */
export const processIncomingMessage = vi
  .fn()
  .mockImplementation(async (message: { from: string; body: string; messageId: string }) => {
    return {
      success: true,
      messageId: message.messageId,
    };
  });

// Track sent messages for assertions
const sentMessages: Array<{ to: string; body?: string; template?: string }> = [];

export function getSentMessages() {
  return [...sentMessages];
}

export function clearSentMessages() {
  sentMessages.length = 0;
}

// Default export
export default {
  sendTextMessage,
  sendTemplateMessage,
  sendRoundReminder,
  verifyWebhook,
  processIncomingMessage,
  setWhatsAppMockConfig,
  resetWhatsAppMock,
  getWhatsAppMockConfig,
  getSentMessages,
  clearSentMessages,
};
