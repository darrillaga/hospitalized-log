import { z } from "zod";
import { prisma } from "@/lib/db";
import { validatePatientAccess } from "@/lib/api-utils";
import {
  McpContext,
  McpToolResult,
  patientIdSchema,
  paginationSchema,
  dateRangeSchema,
} from "../types";

// Input schemas
const listNotesSchema = patientIdSchema.merge(paginationSchema).merge(dateRangeSchema);

const createNoteSchema = patientIdSchema.extend({
  content: z.string().min(1).max(10000).describe("The note content"),
  type: z.enum(["TEXT", "VOICE"]).default("TEXT").describe("Note type"),
});

const getNoteSchema = z.object({
  noteId: z.string().min(1).describe("The note ID"),
});

const updateNoteSchema = z.object({
  noteId: z.string().min(1).describe("The note ID"),
  content: z.string().min(1).max(10000).describe("The updated note content"),
});

const deleteNoteSchema = z.object({
  noteId: z.string().min(1).describe("The note ID to delete"),
});

// Handlers
export async function listNotes(
  input: z.infer<typeof listNotesSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId);
  if (!access) {
    return { success: false, error: "Access denied to this patient" };
  }

  const where: {
    patientId: string;
    createdAt?: { gte?: Date; lte?: Date };
  } = { patientId: input.patientId };

  if (input.startDate || input.endDate) {
    where.createdAt = {};
    if (input.startDate) where.createdAt.gte = new Date(input.startDate);
    if (input.endDate) where.createdAt.lte = new Date(input.endDate);
  }

  const [notes, total] = await Promise.all([
    prisma.note.findMany({
      where,
      include: {
        author: {
          select: { name: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: input.limit,
      skip: input.offset,
    }),
    prisma.note.count({ where }),
  ]);

  return {
    success: true,
    data: {
      notes: notes.map((n) => ({
        id: n.id,
        content: n.content,
        type: n.type,
        author: n.author.name || n.author.email,
        createdAt: n.createdAt.toISOString(),
        updatedAt: n.updatedAt.toISOString(),
      })),
      total,
      limit: input.limit,
      offset: input.offset,
    },
  };
}

export async function createNote(
  input: z.infer<typeof createNoteSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const access = await validatePatientAccess(context.userId, input.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied. Caregiver role required." };
  }

  const note = await prisma.note.create({
    data: {
      patientId: input.patientId,
      authorId: context.userId,
      content: input.content,
      type: input.type,
    },
  });

  return {
    success: true,
    data: {
      id: note.id,
      content: note.content,
      type: note.type,
      createdAt: note.createdAt.toISOString(),
    },
  };
}

export async function getNote(
  input: z.infer<typeof getNoteSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const note = await prisma.note.findUnique({
    where: { id: input.noteId },
    include: {
      author: {
        select: { name: true, email: true },
      },
    },
  });

  if (!note) {
    return { success: false, error: "Note not found" };
  }

  const access = await validatePatientAccess(context.userId, note.patientId);
  if (!access) {
    return { success: false, error: "Access denied to this note" };
  }

  return {
    success: true,
    data: {
      id: note.id,
      content: note.content,
      type: note.type,
      author: note.author.name || note.author.email,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
    },
  };
}

export async function updateNote(
  input: z.infer<typeof updateNoteSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const note = await prisma.note.findUnique({
    where: { id: input.noteId },
  });

  if (!note) {
    return { success: false, error: "Note not found" };
  }

  const access = await validatePatientAccess(context.userId, note.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied. Caregiver role required." };
  }

  const updated = await prisma.note.update({
    where: { id: input.noteId },
    data: { content: input.content },
  });

  return {
    success: true,
    data: {
      id: updated.id,
      content: updated.content,
      updatedAt: updated.updatedAt.toISOString(),
    },
  };
}

export async function deleteNote(
  input: z.infer<typeof deleteNoteSchema>,
  context: McpContext
): Promise<McpToolResult> {
  const note = await prisma.note.findUnique({
    where: { id: input.noteId },
  });

  if (!note) {
    return { success: false, error: "Note not found" };
  }

  const access = await validatePatientAccess(context.userId, note.patientId, "CAREGIVER");
  if (!access) {
    return { success: false, error: "Access denied. Caregiver role required." };
  }

  await prisma.note.delete({ where: { id: input.noteId } });

  return {
    success: true,
    data: { deleted: true, noteId: input.noteId },
  };
}

// Tool definitions for MCP
export const noteTools = [
  {
    name: "list_notes",
    description: "List notes for a patient with optional pagination and date filtering.",
    inputSchema: listNotesSchema,
    handler: listNotes,
  },
  {
    name: "create_note",
    description:
      "Create a new note for a patient. Use this to record observations, events, or any information about the patient's care.",
    inputSchema: createNoteSchema,
    handler: createNote,
  },
  {
    name: "get_note",
    description: "Get a specific note by its ID.",
    inputSchema: getNoteSchema,
    handler: getNote,
  },
  {
    name: "update_note",
    description: "Update an existing note's content.",
    inputSchema: updateNoteSchema,
    handler: updateNote,
  },
  {
    name: "delete_note",
    description: "Delete a note by its ID.",
    inputSchema: deleteNoteSchema,
    handler: deleteNote,
  },
];
