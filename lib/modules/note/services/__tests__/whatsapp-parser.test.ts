import { describe, it, expect } from "vitest";
import {
  parseWhatsAppExport,
  generateContentHash,
  ParsedWhatsAppMessage,
} from "../whatsapp-parser.service";

describe("whatsapp-parser", () => {
  describe("parseWhatsAppExport", () => {
    describe("bracketed format", () => {
      it("parses US date format with AM/PM", () => {
        const text = "[1/15/26, 10:30:45 AM] John: Hello world";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.sender).toBe("John");
        expect(result.messages[0]!.content).toBe("Hello world");
        expect(result.messages[0]!.timestamp.getFullYear()).toBe(2026);
        expect(result.messages[0]!.timestamp.getMonth()).toBe(0); // January
        expect(result.messages[0]!.timestamp.getDate()).toBe(15);
        expect(result.messages[0]!.timestamp.getHours()).toBe(10);
        expect(result.messages[0]!.timestamp.getMinutes()).toBe(30);
        expect(result.messages[0]!.timestamp.getSeconds()).toBe(45);
      });

      it("parses PM times correctly", () => {
        const text = "[1/15/26, 2:30:00 PM] Jane: Good afternoon";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.timestamp.getHours()).toBe(14);
      });

      it("parses 12 AM as midnight", () => {
        const text = "[1/15/26, 12:00:00 AM] Night: Midnight message";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.timestamp.getHours()).toBe(0);
      });

      it("parses 12 PM as noon", () => {
        const text = "[1/15/26, 12:00:00 PM] Day: Noon message";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.timestamp.getHours()).toBe(12);
      });

      it("parses time without seconds", () => {
        const text = "[1/15/26, 10:30 AM] Short: No seconds";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.timestamp.getHours()).toBe(10);
        expect(result.messages[0]!.timestamp.getMinutes()).toBe(30);
        expect(result.messages[0]!.timestamp.getSeconds()).toBe(0);
      });

      it("parses a.m./p.m. format (Spanish)", () => {
        const text = "[15/1/26, 2:30:00 p. m.] Maria: Buenas tardes";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.sender).toBe("Maria");
        expect(result.messages[0]!.timestamp.getHours()).toBe(14);
      });

      it("parses multiple messages", () => {
        const text = `[1/15/26, 10:30:45 AM] John: Hello
[1/15/26, 10:31:00 AM] Jane: Hi there
[1/15/26, 10:32:00 AM] John: How are you?`;

        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(3);
        expect(result.messages[0]!.sender).toBe("John");
        expect(result.messages[1]!.sender).toBe("Jane");
        expect(result.messages[2]!.sender).toBe("John");
      });
    });

    describe("non-bracketed format", () => {
      it("parses US date format with dash separator", () => {
        const text = "1/15/26, 10:30:45 AM - John: Hello world";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.sender).toBe("John");
        expect(result.messages[0]!.content).toBe("Hello world");
      });

      it("parses without seconds", () => {
        const text = "1/15/26, 10:30 AM - John: Hi";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.sender).toBe("John");
      });
    });

    describe("date format variants", () => {
      it("parses DD/MM/YY format", () => {
        const text = "[15/1/26, 10:30:45 AM] Euro: European format";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        // 15 > 12 so must be day, 1 is month
        expect(result.messages[0]!.timestamp.getMonth()).toBe(0); // January
        expect(result.messages[0]!.timestamp.getDate()).toBe(15);
      });

      it("parses YYYY-MM-DD format", () => {
        const text = "[2026-01-15, 10:30:45 AM] ISO: ISO format";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.timestamp.getFullYear()).toBe(2026);
        expect(result.messages[0]!.timestamp.getMonth()).toBe(0);
        expect(result.messages[0]!.timestamp.getDate()).toBe(15);
      });

      it("parses 24-hour time format (no AM/PM)", () => {
        const text = "[15/1/26, 14:30:00] Military: Twenty four hours";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.timestamp.getHours()).toBe(14);
      });
    });

    describe("multi-line messages", () => {
      it("appends continuation lines to previous message", () => {
        const text = `[1/15/26, 10:30:45 AM] John: Line one
Line two
Line three
[1/15/26, 10:31:00 AM] Jane: Response`;

        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(2);
        expect(result.messages[0]!.content).toBe("Line one\nLine two\nLine three");
        expect(result.messages[1]!.content).toBe("Response");
      });

      it("handles multi-line with empty lines", () => {
        const text = `[1/15/26, 10:30:45 AM] John: First line

Third line after blank
[1/15/26, 10:31:00 AM] Jane: Next`;

        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(2);
        expect(result.messages[0]!.content).toBe("First line\n\nThird line after blank");
      });
    });

    describe("system messages", () => {
      it("skips encrypted notice (English)", () => {
        const text =
          "[1/15/26, 10:30:00 AM] Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(0);
        expect(result.systemMessagesSkipped).toBe(1);
      });

      it("skips encrypted notice (Spanish)", () => {
        const text =
          "[1/15/26, 10:30:00 AM] Los mensajes y las llamadas están cifrados de extremo a extremo.";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(0);
        expect(result.systemMessagesSkipped).toBe(1);
      });

      it("skips group creation messages", () => {
        const text = "[1/15/26, 10:30:00 AM] John created group \"Family\"";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(0);
        expect(result.systemMessagesSkipped).toBe(1);
      });

      it("skips member added/removed messages", () => {
        const text = `[1/15/26, 10:30:00 AM] John added Jane
[1/15/26, 10:31:00 AM] John removed Bob`;

        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(0);
        expect(result.systemMessagesSkipped).toBe(2);
      });

      it("skips non-bracketed system messages", () => {
        const text =
          "1/15/26, 10:30:00 AM - Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(0);
        expect(result.systemMessagesSkipped).toBe(1);
      });

      it("counts system messages in mixed content", () => {
        const text = `[1/15/26, 10:00:00 AM] Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.
[1/15/26, 10:30:00 AM] John: Hello
[1/15/26, 10:31:00 AM] Jane left
[1/15/26, 10:32:00 AM] Jane: I'm back`;

        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(2);
        expect(result.systemMessagesSkipped).toBe(2);
      });
    });

    describe("media placeholders", () => {
      it("keeps English media omitted placeholder", () => {
        const text = "[1/15/26, 10:30:45 AM] John: <Media omitted>";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.content).toBe("<Media omitted>");
      });

      it("keeps Spanish media omitted placeholder", () => {
        const text = "[1/15/26, 10:30:45 AM] Maria: <Multimedia omitido>";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.content).toBe("<Multimedia omitido>");
      });
    });

    describe("edge cases", () => {
      it("returns empty result for empty string", () => {
        const result = parseWhatsAppExport("");

        expect(result.messages).toHaveLength(0);
        expect(result.systemMessagesSkipped).toBe(0);
        expect(result.parseErrors).toBe(0);
        expect(result.totalLines).toBe(0);
      });

      it("returns empty result for whitespace-only string", () => {
        const result = parseWhatsAppExport("   \n  \n  ");

        expect(result.messages).toHaveLength(0);
        expect(result.totalLines).toBe(0); // early return for whitespace-only
      });

      it("handles sender names with special characters", () => {
        const text = "[1/15/26, 10:30:45 AM] José García (+54 11 1234-5678): Hola";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.sender).toBe("José García (+54 11 1234-5678)");
      });

      it("handles message content with colons", () => {
        const text = "[1/15/26, 10:30:45 AM] John: Time is: 10:30 AM: good morning";
        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.messages[0]!.content).toBe("Time is: 10:30 AM: good morning");
      });

      it("counts totalLines correctly", () => {
        const text = "Line 1\nLine 2\nLine 3\nLine 4";
        const result = parseWhatsAppExport(text);

        expect(result.totalLines).toBe(4);
      });

      it("counts parse errors for unrecognized lines", () => {
        // Second line is continuation of first (no timestamp), so only 1 parse error
        const text = `This is not a WhatsApp message
Neither is this
[1/15/26, 10:30:45 AM] John: But this is`;

        const result = parseWhatsAppExport(text);

        expect(result.messages).toHaveLength(1);
        expect(result.parseErrors).toBe(1);
      });

      it("handles large export with mixed content", () => {
        const lines: string[] = [];
        lines.push(
          "[1/1/26, 9:00:00 AM] Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them."
        );
        for (let i = 0; i < 100; i++) {
          const hour = 9 + Math.floor(i / 60);
          const min = i % 60;
          const sender = i % 2 === 0 ? "Alice" : "Bob";
          lines.push(
            `[1/1/26, ${hour}:${min.toString().padStart(2, "0")}:00 AM] ${sender}: Message ${i}`
          );
        }

        const result = parseWhatsAppExport(lines.join("\n"));

        expect(result.messages).toHaveLength(100);
        expect(result.systemMessagesSkipped).toBe(1);
      });
    });
  });

  describe("generateContentHash", () => {
    it("generates a SHA-256 hex string", () => {
      const hash = generateContentHash("John", new Date("2026-01-15T10:30:00Z"), "Hello");

      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it("is deterministic", () => {
      const date = new Date("2026-01-15T10:30:00Z");
      const hash1 = generateContentHash("John", date, "Hello");
      const hash2 = generateContentHash("John", date, "Hello");

      expect(hash1).toBe(hash2);
    });

    it("produces different hashes for different senders", () => {
      const date = new Date("2026-01-15T10:30:00Z");
      const hash1 = generateContentHash("John", date, "Hello");
      const hash2 = generateContentHash("Jane", date, "Hello");

      expect(hash1).not.toBe(hash2);
    });

    it("produces different hashes for different timestamps", () => {
      const date1 = new Date("2026-01-15T10:30:00Z");
      const date2 = new Date("2026-01-15T10:31:00Z");
      const hash1 = generateContentHash("John", date1, "Hello");
      const hash2 = generateContentHash("John", date2, "Hello");

      expect(hash1).not.toBe(hash2);
    });

    it("produces different hashes for different content", () => {
      const date = new Date("2026-01-15T10:30:00Z");
      const hash1 = generateContentHash("John", date, "Hello");
      const hash2 = generateContentHash("John", date, "Hi");

      expect(hash1).not.toBe(hash2);
    });
  });
});
