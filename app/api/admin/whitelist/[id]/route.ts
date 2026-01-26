import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, notFound, serverError } from "@/lib/api-utils";
import { isAdmin } from "@/lib/admin";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// DELETE /api/admin/whitelist/[id] - Remove from whitelist
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !isAdmin(user.email)) {
      return unauthorized();
    }

    const { id } = await params;

    // Check if exists
    const entry = await prisma.whitelistEntry.findUnique({
      where: { id },
    });

    if (!entry) {
      return notFound("Entrada no encontrada");
    }

    // Prevent removing yourself
    if (entry.email === user.email?.toLowerCase()) {
      return NextResponse.json(
        { error: "No puedes eliminarte a ti mismo de la lista" },
        { status: 400 }
      );
    }

    await prisma.whitelistEntry.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to remove from whitelist");
  }
}
