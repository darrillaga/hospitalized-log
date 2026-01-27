import { createHash } from "crypto";

export interface ParsedWhatsAppMessage {
  sender: string;
  timestamp: Date;
  content: string;
}

export interface WhatsAppParseResult {
  messages: ParsedWhatsAppMessage[];
  systemMessagesSkipped: number;
  parseErrors: number;
  totalLines: number;
}

// Bracketed format: [M/D/YY, H:MM:SS AM/PM] Sender: message
// Also handles [DD/MM/YY, ...] and [YYYY-MM-DD, ...]
const BRACKETED_RE =
  /^\[(\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}),\s+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?\s?m\.?|p\.?\s?m\.?|AM|PM|A\.M\.|P\.M\.)?)\]\s+(.+?):\s([\s\S]*)$/i;

// Non-bracketed format: M/D/YY, H:MM:SS AM/PM - Sender: message
const UNBRACKETED_RE =
  /^(\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}),\s+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?\s?m\.?|p\.?\s?m\.?|AM|PM|A\.M\.|P\.M\.)?)\s+-\s+(.+?):\s([\s\S]*)$/i;

// System message patterns (bracketed and non-bracketed)
const BRACKETED_SYSTEM_RE =
  /^\[(\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}),\s+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?\s?m\.?|p\.?\s?m\.?|AM|PM|A\.M\.|P\.M\.)?)\]\s+(.+)$/i;
const UNBRACKETED_SYSTEM_RE =
  /^(\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}),\s+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:a\.?\s?m\.?|p\.?\s?m\.?|AM|PM|A\.M\.|P\.M\.)?)\s+-\s+(.+)$/i;

// Known system message content patterns
const SYSTEM_PATTERNS = [
  /messages and calls are end-to-end encrypted/i,
  /los mensajes y las llamadas están cifrados/i,
  /cifrado de extremo a extremo/i,
  /created group/i,
  /creó el grupo/i,
  /added\s+/i,
  /agregó a/i,
  /removed\s+/i,
  /eliminó a/i,
  /left$/i,
  /salió$/i,
  /changed the subject/i,
  /cambió el asunto/i,
  /changed this group's icon/i,
  /cambió el icono/i,
  /changed the group description/i,
  /cambió la descripción del grupo/i,
  /you were added/i,
  /te agregaron/i,
  /your security code .* changed/i,
  /el código de seguridad .* cambió/i,
  /disappeared messages were turned/i,
  /se activaron los mensajes temporales/i,
  /se desactivaron los mensajes temporales/i,
];

function isSystemMessage(text: string): boolean {
  return SYSTEM_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Parse a date string from WhatsApp export.
 * Handles M/D/YY, D/M/YY (by trying both), and YYYY-MM-DD formats.
 */
function parseDate(dateStr: string, timeStr: string): Date | null {
  const cleanTime = timeStr.trim();
  const parts = dateStr.split(/[/.-]/);
  if (parts.length !== 3) return null;

  let year: number;
  let month: number;
  let day: number;

  const p0 = parseInt(parts[0]!, 10);
  const p1 = parseInt(parts[1]!, 10);
  const p2 = parseInt(parts[2]!, 10);

  if (parts[0]!.length === 4) {
    // YYYY-MM-DD
    year = p0;
    month = p1;
    day = p2;
  } else {
    // Two-digit year
    year = p2 < 100 ? 2000 + p2 : p2;

    // Try M/D/YY first (US format), validate
    if (p0 >= 1 && p0 <= 12 && p1 >= 1 && p1 <= 31) {
      month = p0;
      day = p1;
    } else if (p1 >= 1 && p1 <= 12 && p0 >= 1 && p0 <= 31) {
      // D/M/YY (EU format)
      day = p0;
      month = p1;
    } else {
      return null;
    }
  }

  // Parse time
  const timeMatch = cleanTime.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?|AM|PM|A\.M\.|P\.M\.)?$/i
  );
  if (!timeMatch) return null;

  let hours = parseInt(timeMatch[1]!, 10);
  const minutes = parseInt(timeMatch[2]!, 10);
  const seconds = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
  const ampm = timeMatch[4]?.replace(/[.\s]/g, "").toUpperCase();

  if (ampm) {
    if (ampm === "PM" && hours < 12) hours += 12;
    if (ampm === "AM" && hours === 12) hours = 0;
  }

  const date = new Date(year, month - 1, day, hours, minutes, seconds);
  if (isNaN(date.getTime())) return null;

  return date;
}

function startsWithTimestamp(line: string): boolean {
  return (
    BRACKETED_RE.test(line) ||
    UNBRACKETED_RE.test(line) ||
    BRACKETED_SYSTEM_RE.test(line) ||
    UNBRACKETED_SYSTEM_RE.test(line)
  );
}

/**
 * Parse a WhatsApp chat export text file into structured messages.
 */
export function parseWhatsAppExport(text: string): WhatsAppParseResult {
  if (!text || !text.trim()) {
    return { messages: [], systemMessagesSkipped: 0, parseErrors: 0, totalLines: 0 };
  }

  const rawLines = text.split("\n");
  const totalLines = rawLines.length;

  // Group continuation lines with their parent
  const logicalLines: string[] = [];
  for (const line of rawLines) {
    if (startsWithTimestamp(line) || logicalLines.length === 0) {
      logicalLines.push(line);
    } else {
      // Continuation of previous message
      logicalLines[logicalLines.length - 1] += "\n" + line;
    }
  }

  const messages: ParsedWhatsAppMessage[] = [];
  let systemMessagesSkipped = 0;
  let parseErrors = 0;

  for (const line of logicalLines) {
    if (!line.trim()) continue;

    // Try bracketed user message
    let match = BRACKETED_RE.exec(line);
    if (match) {
      const date = parseDate(match[1]!, match[2]!);
      if (date) {
        messages.push({
          sender: match[3]!.trim(),
          timestamp: date,
          content: match[4]!,
        });
        continue;
      }
    }

    // Try non-bracketed user message
    match = UNBRACKETED_RE.exec(line);
    if (match) {
      const date = parseDate(match[1]!, match[2]!);
      if (date) {
        messages.push({
          sender: match[3]!.trim(),
          timestamp: date,
          content: match[4]!,
        });
        continue;
      }
    }

    // Try bracketed system message
    match = BRACKETED_SYSTEM_RE.exec(line);
    if (match) {
      const msgText = match[3]!.trim();
      if (isSystemMessage(msgText)) {
        systemMessagesSkipped++;
        continue;
      }
      // Could be a message without colon separator (unusual but possible)
      // Treat as parse error
    }

    // Try non-bracketed system message
    match = UNBRACKETED_SYSTEM_RE.exec(line);
    if (match) {
      const msgText = match[3]!.trim();
      if (isSystemMessage(msgText)) {
        systemMessagesSkipped++;
        continue;
      }
    }

    // Line doesn't match any known format (not a continuation, not a timestamp line)
    // Skip blank-ish or truly unparseable lines
    if (line.trim()) {
      parseErrors++;
    }
  }

  return {
    messages,
    systemMessagesSkipped,
    parseErrors,
    totalLines,
  };
}

/**
 * Generate a deterministic SHA-256 hash for dedup.
 * Hash input: "sender|ISO-timestamp|content"
 */
export function generateContentHash(sender: string, timestamp: Date, content: string): string {
  const input = `${sender}|${timestamp.toISOString()}|${content}`;
  return createHash("sha256").update(input).digest("hex");
}
