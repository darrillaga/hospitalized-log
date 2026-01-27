import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  deleteContactCommand,
  deleteContactSchema,
} from "@/lib/modules/patient/patient.module";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: deleteContactSchema,
    handler: deleteContactCommand,
  });
}
