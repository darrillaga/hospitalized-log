import { NextRequest } from "next/server";
import { handleCommand } from "@/lib/modules/core/core.module";
import {
  createContactCommand,
  createContactSchema,
} from "@/lib/modules/patient/patient.module";

export async function POST(request: NextRequest) {
  return handleCommand(request, {
    schema: createContactSchema,
    handler: createContactCommand,
    successStatus: 201,
  });
}
