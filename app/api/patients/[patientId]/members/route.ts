import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  listMembersCommand,
  addMemberCommand,
  listMembersSchema,
  addMemberSchema,
} from "@/lib/modules/member/member.module";

interface RouteParams {
  params: Promise<{ patientId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: listMembersSchema,
    handler: listMembersCommand,
  });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: addMemberSchema,
    requiredRole: "OWNER",
    handler: addMemberCommand,
    successStatus: 201,
  });
}
