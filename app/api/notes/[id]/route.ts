import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  getNoteCommand,
  updateNoteCommand,
  deleteNoteCommand,
  getNoteSchema,
  updateNoteSchema,
  deleteNoteSchema,
} from "@/lib/modules/note/note.module";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: getNoteSchema,
    handler: getNoteCommand,
  });
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: updateNoteSchema,
    handler: updateNoteCommand,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: deleteNoteSchema,
    handler: deleteNoteCommand,
  });
}
