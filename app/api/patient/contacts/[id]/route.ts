import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, notFound, serverError } from "@/lib/api-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// DELETE /api/patient/contacts/[id] - Delete emergency contact
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.emergencyContact.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Contact not found");
    }

    await prisma.emergencyContact.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to delete contact");
  }
}
