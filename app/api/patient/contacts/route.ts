import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const createContactSchema = z.object({
  patientId: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(1),
  relationship: z.string().optional(),
});

// POST /api/patient/contacts - Add emergency contact
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const result = createContactSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { patientId, name, phone, relationship } = result.data;

    const contact = await prisma.emergencyContact.create({
      data: {
        patientId,
        name,
        phone,
        relationship,
      },
    });

    return NextResponse.json(contact, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to add contact");
  }
}
