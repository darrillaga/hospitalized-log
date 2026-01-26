import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, serverError } from "@/lib/api-utils";

const questionPriorities = ["LOW", "MEDIUM", "HIGH"] as const;
const questionStatuses = ["PENDING", "ASKED", "ANSWERED"] as const;

const createQuestionSchema = z.object({
  patientId: z.string().min(1),
  content: z.string().min(1),
  category: z.string().optional(),
  priority: z.enum(questionPriorities).default("MEDIUM"),
});

// GET /api/questions - List questions for a patient
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get("patientId");
    const status = searchParams.get("status");

    if (!patientId) {
      return badRequest("Patient ID is required");
    }

    const questions = await prisma.question.findMany({
      where: {
        patientId,
        ...(status && { status: status as typeof questionStatuses[number] }),
      },
      orderBy: [
        { priority: "desc" },
        { createdAt: "desc" },
      ],
      include: {
        createdBy: {
          select: { id: true, name: true, image: true },
        },
        answeredBy: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json({ questions });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch questions");
  }
}

// POST /api/questions - Create a new question
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const body = await request.json();
    const result = createQuestionSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { patientId, content, category, priority } = result.data;

    const question = await prisma.question.create({
      data: {
        patientId,
        content,
        category,
        priority,
        createdById: user.id,
      },
      include: {
        createdBy: {
          select: { id: true, name: true, image: true },
        },
      },
    });

    return NextResponse.json(question, { status: 201 });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to create question");
  }
}
