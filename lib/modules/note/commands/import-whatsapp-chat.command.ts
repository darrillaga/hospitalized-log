import { randomUUID } from "crypto";
import { hasFeature } from "@/lib/feature-flags";
import { CommandContext } from "@/lib/modules/core/types/context";
import { ForbiddenError } from "@/lib/modules/core/errors";
import { noteRepository } from "../repositories/note.repository";
import { ImportWhatsAppChatInput, ImportWhatsAppChatOutput } from "../dto/note.dto";
import { parseWhatsAppExport, generateContentHash } from "../services/whatsapp-parser.service";
import { Prisma } from "@prisma/client";

const CHUNK_SIZE = 100;

export async function importWhatsAppChatCommand(
  input: ImportWhatsAppChatInput,
  context: CommandContext
): Promise<ImportWhatsAppChatOutput> {
  const userId = context.user!.id;

  // Check feature flag
  const allowed = await hasFeature(userId, "chatImport");
  if (!allowed) {
    throw new ForbiddenError("Esta función requiere una suscripción premium");
  }

  // Parse the WhatsApp export
  const parseResult = parseWhatsAppExport(input.fileContent);

  if (parseResult.messages.length === 0) {
    return {
      importBatchId: "",
      importedCount: 0,
      duplicateCount: 0,
      skippedSystemMessages: parseResult.systemMessagesSkipped,
      parseErrors: parseResult.parseErrors,
    };
  }

  const importBatchId = randomUUID();

  // Build note data array
  const noteData: Prisma.NoteCreateManyInput[] = parseResult.messages.map((msg) => ({
    patientId: input.patientId,
    authorId: userId,
    content: `[${msg.sender}] ${msg.content}`,
    type: "WHATSAPP_IMPORT" as const,
    source: "whatsapp",
    sourceHash: generateContentHash(msg.sender, msg.timestamp, msg.content),
    sourceMetadata: {
      sender: msg.sender,
      originalTimestamp: msg.timestamp.toISOString(),
      importBatchId,
    },
    createdAt: msg.timestamp,
  }));

  // Process in chunks
  let importedCount = 0;
  for (let i = 0; i < noteData.length; i += CHUNK_SIZE) {
    const chunk = noteData.slice(i, i + CHUNK_SIZE);
    const result = await noteRepository.createManySkipDuplicates(chunk);
    importedCount += result.count;
  }

  const duplicateCount = noteData.length - importedCount;

  return {
    importBatchId,
    importedCount,
    duplicateCount,
    skippedSystemMessages: parseResult.systemMessagesSkipped,
    parseErrors: parseResult.parseErrors,
  };
}
