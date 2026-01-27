import { describe, it, expect, beforeEach, vi } from "vitest";
import { GET, POST } from "@/app/api/webhooks/whatsapp/route";
import { initializeWebhookMocks } from "../../helpers/mock-initializers";
import {
  prismaMock,
  createMockPatient,
  createMockUser,
  createMockNote,
} from "../../__mocks__/prisma";
import { createTestRequest, parseResponse } from "../../helpers/test-client";

describe("/api/webhooks/whatsapp", () => {
  beforeEach(() => {
    initializeWebhookMocks();
  });

  describe("GET /api/webhooks/whatsapp (Webhook Verification)", () => {
    it("verifies webhook with correct token", async () => {
      process.env.WHATSAPP_VERIFY_TOKEN = "test-verify-token";

      const request = createTestRequest("/api/webhooks/whatsapp", {
        searchParams: {
          "hub.mode": "subscribe",
          "hub.verify_token": "test-verify-token",
          "hub.challenge": "challenge-string-123",
        },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(200);
      const text = await response.text();
      expect(text).toBe("challenge-string-123");
    });

    it("returns 403 for incorrect token", async () => {
      process.env.WHATSAPP_VERIFY_TOKEN = "correct-token";

      const request = createTestRequest("/api/webhooks/whatsapp", {
        searchParams: {
          "hub.mode": "subscribe",
          "hub.verify_token": "wrong-token",
          "hub.challenge": "challenge-string",
        },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns 403 for incorrect mode", async () => {
      process.env.WHATSAPP_VERIFY_TOKEN = "test-token";

      const request = createTestRequest("/api/webhooks/whatsapp", {
        searchParams: {
          "hub.mode": "wrong-mode",
          "hub.verify_token": "test-token",
          "hub.challenge": "challenge-string",
        },
      });

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });

    it("returns 403 when no params provided", async () => {
      const request = createTestRequest("/api/webhooks/whatsapp");

      const response = await GET(request as never);

      expect(response.status).toBe(403);
    });
  });

  describe("POST /api/webhooks/whatsapp (Receive Messages)", () => {
    it("returns 400 for invalid object type", async () => {
      const request = createTestRequest("/api/webhooks/whatsapp", {
        method: "POST",
        body: {
          object: "invalid_object",
          entry: [],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(400);
      const data = await parseResponse<{ error: string }>(response);
      expect(data.error).toBe("Invalid object");
    });

    it("processes text message successfully", async () => {
      // Mock that message doesn't exist
      prismaMock.whatsAppMessage.findUnique.mockResolvedValue(null);

      // Mock creating WhatsApp message
      prismaMock.whatsAppMessage.create.mockResolvedValue({
        id: "wam-1",
        from: "+1234567890",
        body: "Hello from WhatsApp",
        mediaUrl: null,
        messageId: "msg-123",
        processed: false,
        createdNoteId: null,
        receivedAt: new Date(),
      });

      // Mock finding patient
      prismaMock.patient.findFirst.mockResolvedValue(createMockPatient() as never);

      // Mock system user
      prismaMock.user.findFirst.mockResolvedValue(
        createMockUser({ email: "whatsapp@system.local" }) as never
      );

      // Mock creating note
      prismaMock.note.create.mockResolvedValue(
        createMockNote({ content: "Hello from WhatsApp" }) as never
      );

      // Mock updating WhatsApp message
      prismaMock.whatsAppMessage.update.mockResolvedValue({} as never);

      const request = createTestRequest("/api/webhooks/whatsapp", {
        method: "POST",
        body: {
          object: "whatsapp_business_account",
          entry: [
            {
              id: "entry-1",
              changes: [
                {
                  value: {
                    messaging_product: "whatsapp",
                    metadata: {
                      display_phone_number: "+0987654321",
                      phone_number_id: "phone-123",
                    },
                    messages: [
                      {
                        from: "+1234567890",
                        id: "msg-123",
                        timestamp: String(Date.now() / 1000),
                        type: "text",
                        text: { body: "Hello from WhatsApp" },
                      },
                    ],
                  },
                  field: "messages",
                },
              ],
            },
          ],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ success: boolean }>(response);
      expect(data.success).toBe(true);
    });

    it("skips already processed messages", async () => {
      // Mock that message already exists
      prismaMock.whatsAppMessage.findUnique.mockResolvedValue({
        id: "wam-1",
        from: "+1234567890",
        body: "Already processed",
        mediaUrl: null,
        messageId: "msg-existing",
        processed: true,
        createdNoteId: "note-1",
        receivedAt: new Date(),
      });

      const request = createTestRequest("/api/webhooks/whatsapp", {
        method: "POST",
        body: {
          object: "whatsapp_business_account",
          entry: [
            {
              id: "entry-1",
              changes: [
                {
                  value: {
                    messaging_product: "whatsapp",
                    metadata: {
                      display_phone_number: "+0987654321",
                      phone_number_id: "phone-123",
                    },
                    messages: [
                      {
                        from: "+1234567890",
                        id: "msg-existing",
                        timestamp: String(Date.now() / 1000),
                        type: "text",
                        text: { body: "Already processed" },
                      },
                    ],
                  },
                  field: "messages",
                },
              ],
            },
          ],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      // Should not create a new WhatsApp message
      expect(prismaMock.whatsAppMessage.create).not.toHaveBeenCalled();
    });

    it("handles image message type", async () => {
      prismaMock.whatsAppMessage.findUnique.mockResolvedValue(null);
      prismaMock.whatsAppMessage.create.mockResolvedValue({
        id: "wam-2",
        from: "+1234567890",
        body: "[Imagen recibida]",
        mediaUrl: null,
        messageId: "msg-image",
        processed: false,
        createdNoteId: null,
        receivedAt: new Date(),
      });
      prismaMock.patient.findFirst.mockResolvedValue(createMockPatient() as never);
      prismaMock.user.findFirst.mockResolvedValue(
        createMockUser({ email: "whatsapp@system.local" }) as never
      );
      prismaMock.note.create.mockResolvedValue(
        createMockNote({ content: "[Imagen recibida]" }) as never
      );
      prismaMock.whatsAppMessage.update.mockResolvedValue({} as never);

      const request = createTestRequest("/api/webhooks/whatsapp", {
        method: "POST",
        body: {
          object: "whatsapp_business_account",
          entry: [
            {
              id: "entry-1",
              changes: [
                {
                  value: {
                    messaging_product: "whatsapp",
                    metadata: {
                      display_phone_number: "+0987654321",
                      phone_number_id: "phone-123",
                    },
                    messages: [
                      {
                        from: "+1234567890",
                        id: "msg-image",
                        timestamp: String(Date.now() / 1000),
                        type: "image",
                        image: {
                          id: "image-123",
                          mime_type: "image/jpeg",
                          sha256: "abc123",
                        },
                      },
                    ],
                  },
                  field: "messages",
                },
              ],
            },
          ],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
    });

    it("handles entry with no messages", async () => {
      const request = createTestRequest("/api/webhooks/whatsapp", {
        method: "POST",
        body: {
          object: "whatsapp_business_account",
          entry: [
            {
              id: "entry-1",
              changes: [
                {
                  value: {
                    messaging_product: "whatsapp",
                    metadata: {
                      display_phone_number: "+0987654321",
                      phone_number_id: "phone-123",
                    },
                    // No messages
                  },
                  field: "messages",
                },
              ],
            },
          ],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      const data = await parseResponse<{ success: boolean }>(response);
      expect(data.success).toBe(true);
    });

    it("ignores non-message field changes", async () => {
      const request = createTestRequest("/api/webhooks/whatsapp", {
        method: "POST",
        body: {
          object: "whatsapp_business_account",
          entry: [
            {
              id: "entry-1",
              changes: [
                {
                  value: {
                    messaging_product: "whatsapp",
                    metadata: {
                      display_phone_number: "+0987654321",
                      phone_number_id: "phone-123",
                    },
                  },
                  field: "statuses", // Not messages
                },
              ],
            },
          ],
        },
      });

      const response = await POST(request as never);

      expect(response.status).toBe(200);
      expect(prismaMock.whatsAppMessage.create).not.toHaveBeenCalled();
    });
  });
});
