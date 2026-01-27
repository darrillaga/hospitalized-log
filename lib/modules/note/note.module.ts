// Note module - public API

// Commands
export { createNoteCommand } from "./commands/create-note.command";
export { updateNoteCommand } from "./commands/update-note.command";
export { deleteNoteCommand } from "./commands/delete-note.command";
export { getNoteCommand } from "./commands/get-note.command";
export { listNotesCommand } from "./commands/list-notes.command";

// DTOs
export type {
  CreateNoteInput,
  UpdateNoteInput,
  GetNoteInput,
  DeleteNoteInput,
  ListNotesInput,
  NoteOutput,
  ListNotesOutput,
  DeleteNoteOutput,
} from "./dto/note.dto";
export {
  createNoteSchema,
  updateNoteSchema,
  getNoteSchema,
  deleteNoteSchema,
  listNotesSchema,
} from "./dto/note.dto";

// Repository (for testing/advanced use cases)
export { noteRepository } from "./repositories/note.repository";
