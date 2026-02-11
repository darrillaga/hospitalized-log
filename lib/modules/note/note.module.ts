// Note module - public API

// Commands
export { createNoteCommand } from "./commands/create-note.command";
export { updateNoteCommand } from "./commands/update-note.command";
export { deleteNoteCommand } from "./commands/delete-note.command";
export { getNoteCommand } from "./commands/get-note.command";
export { listNotesCommand } from "./commands/list-notes.command";
export { importWhatsAppChatCommand } from "./commands/import-whatsapp-chat.command";

// DTOs
export type {
  CreateNoteInput,
  UpdateNoteInput,
  GetNoteInput,
  DeleteNoteInput,
  ListNotesInput,
  ImportWhatsAppChatInput,
  NoteOutput,
  ListNotesOutput,
  DeleteNoteOutput,
  ImportWhatsAppChatOutput,
} from "./dto/note.dto";
export {
  createNoteSchema,
  updateNoteSchema,
  getNoteSchema,
  deleteNoteSchema,
  listNotesSchema,
  importWhatsAppChatSchema,
} from "./dto/note.dto";

// Repository (for testing/advanced use cases)
export { noteRepository } from "./repositories/note.repository";
