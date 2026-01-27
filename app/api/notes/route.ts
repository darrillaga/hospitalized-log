import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  listNotesCommand,
  createNoteCommand,
  listNotesSchema,
  createNoteSchema,
} from "@/lib/modules/note/note.module";

export async function GET(request: NextRequest) {
  return handleCommand(request, {
    schema: listNotesSchema,
    handler: listNotesCommand,
  });
}

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createNoteSchema,
    requiredRole: "CAREGIVER",
    handler: createNoteCommand,
    successStatus: 201,
  });
}
