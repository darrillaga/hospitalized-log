import { NextRequest } from "next/server";
import { handleCommandWithParams } from "@/lib/modules/core/core.module";
import {
  updateMemberRoleCommand,
  removeMemberCommand,
  updateMemberRoleSchema,
  removeMemberSchema,
} from "@/lib/modules/member/member.module";

interface RouteParams {
  params: Promise<{ patientId: string; memberId: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: updateMemberRoleSchema,
    requiredRole: "OWNER",
    handler: updateMemberRoleCommand,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  return handleCommandWithParams(request, params, {
    schema: removeMemberSchema,
    requiredRole: "OWNER",
    handler: removeMemberCommand,
  });
}
