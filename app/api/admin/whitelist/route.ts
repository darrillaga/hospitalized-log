import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";
import { isAdmin } from "@/lib/admin";

const createWhitelistSchema = z.object({
  email: z.string().email(),
});

// GET /api/admin/whitelist - List all whitelist entries
export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !isAdmin(user.email)) {
      return unauthorized();
    }

    const entries = await prisma.whitelistEntry.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ entries });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch whitelist");
  }
}

// POST /api/admin/whitelist - Add email to whitelist
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !isAdmin(user.email)) {
      return unauthorized();
    }

    const body = await request.json();
    const result = createWhitelistSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid email");
    }

    const email = result.data.email.toLowerCase();

    // Check if already exists
    const existing = await prisma.whitelistEntry.findUnique({
      where: { email },
    });

    if (existing) {
      return badRequest("Este email ya está en la lista");
    }

    const entry = await prisma.whitelistEntry.create({
      data: {
        email,
        approved: true,
        approvedBy: user.email,
        approvedAt: new Date(),
      },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to add to whitelist");
  }
}
