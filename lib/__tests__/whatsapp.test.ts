import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  formatPhoneNumber,
  isWhatsAppConfigured,
  sendTextMessage,
} from "../whatsapp";

// Mock fetch
global.fetch = vi.fn();

describe("whatsapp", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset env vars
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.WHATSAPP_ACCESS_TOKEN;
  });

  describe("formatPhoneNumber", () => {
    it("removes non-numeric characters", () => {
      expect(formatPhoneNumber("+52 55 1234 5678")).toBe("525512345678");
      expect(formatPhoneNumber("(555) 123-4567")).toBe("5551234567");
      expect(formatPhoneNumber("555.123.4567")).toBe("5551234567");
    });

    it("removes leading +", () => {
      expect(formatPhoneNumber("+15551234567")).toBe("15551234567");
    });

    it("handles already clean numbers", () => {
      expect(formatPhoneNumber("15551234567")).toBe("15551234567");
    });
  });

  describe("isWhatsAppConfigured", () => {
    it("returns false when env vars are not set", () => {
      expect(isWhatsAppConfigured()).toBe(false);
    });

    it("returns false when only phone number ID is set", () => {
      process.env.WHATSAPP_PHONE_NUMBER_ID = "123456";
      expect(isWhatsAppConfigured()).toBe(false);
    });

    it("returns false when only access token is set", () => {
      process.env.WHATSAPP_ACCESS_TOKEN = "token123";
      expect(isWhatsAppConfigured()).toBe(false);
    });

    it("returns true when both env vars are set", () => {
      process.env.WHATSAPP_PHONE_NUMBER_ID = "123456";
      process.env.WHATSAPP_ACCESS_TOKEN = "token123";
      expect(isWhatsAppConfigured()).toBe(true);
    });
  });

  describe("sendTextMessage", () => {
    it("returns error when WhatsApp is not configured", async () => {
      const result = await sendTextMessage({
        to: "15551234567",
        text: "Hello",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("WhatsApp not configured");
    });

    it("sends message successfully", async () => {
      process.env.WHATSAPP_PHONE_NUMBER_ID = "123456";
      process.env.WHATSAPP_ACCESS_TOKEN = "token123";

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            messages: [{ id: "wamid.123" }],
          }),
      } as Response);

      const result = await sendTextMessage({
        to: "15551234567",
        text: "Hello",
      });

      expect(result.success).toBe(true);
      expect(result.messageId).toBe("wamid.123");
      expect(fetch).toHaveBeenCalledWith(
        "https://graph.facebook.com/v18.0/123456/messages",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bearer token123",
          }),
        })
      );
    });

    it("handles API errors", async () => {
      process.env.WHATSAPP_PHONE_NUMBER_ID = "123456";
      process.env.WHATSAPP_ACCESS_TOKEN = "token123";

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        json: () =>
          Promise.resolve({
            error: { message: "Invalid recipient" },
          }),
      } as Response);

      const result = await sendTextMessage({
        to: "invalid",
        text: "Hello",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid recipient");
    });

    it("handles network errors", async () => {
      process.env.WHATSAPP_PHONE_NUMBER_ID = "123456";
      process.env.WHATSAPP_ACCESS_TOKEN = "token123";

      vi.mocked(fetch).mockRejectedValueOnce(new Error("Network error"));

      const result = await sendTextMessage({
        to: "15551234567",
        text: "Hello",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Network error");
    });
  });
});
