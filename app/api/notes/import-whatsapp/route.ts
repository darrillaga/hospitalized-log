import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedUser,
  validatePatientAccess,
  unauthorized,
  badRequest,
  forbidden,
  serverError,
} from "@/lib/api-utils";
import { importWhatsAppChatCommand } from "@/lib/modules/note/note.module";
import { AppError } from "@/lib/modules/core/errors";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const patientId = formData.get("patientId") as string | null;

    if (!file) {
      return badRequest("No file provided");
    }

    if (!patientId) {
      return badRequest("patientId is required");
    }

    // Validate file type
    if (!file.name.endsWith(".txt")) {
      return badRequest("Invalid file type. Only .txt files are accepted");
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return badRequest("File too large. Maximum size: 5MB");
    }

    // Validate patient access (CAREGIVER or higher)
    const access = await validatePatientAccess(user.id, patientId, "CAREGIVER");
    if (!access) {
      return forbidden("No tienes acceso a este paciente");
    }

    // Read file content
    const fileContent = await file.text();

    // Execute import command
    const result = await importWhatsAppChatCommand(
      { patientId, fileContent },
      { user: { ...user, role: user.role }, patientAccess: null }
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    console.error("WhatsApp import error:", error);
    return serverError("Error al importar el chat de WhatsApp");
  }
}
