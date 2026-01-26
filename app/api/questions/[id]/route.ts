import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthenticatedUser, unauthorized, badRequest, notFound, serverError } from "@/lib/api-utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const questionPriorities = ["LOW", "MEDIUM", "HIGH"] as const;
const questionStatuses = ["PENDING", "ASKED", "ANSWERED"] as const;

const updateQuestionSchema = z.object({
  content: z.string().min(1).optional(),
  category: z.string().optional(),
  priority: z.enum(questionPriorities).optional(),
  status: z.enum(questionStatuses).optional(),
  answer: z.string().optional(),
});

// GET /api/questions/[id] - Get a single question
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const question = await prisma.question.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: { id: true, name: true, image: true },
        },
        answeredBy: {
          select: { id: true, name: true },
        },
      },
    });

    if (!question) {
      return notFound("Question not found");
    }

    return NextResponse.json(question);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to fetch question");
  }
}

// PUT /api/questions/[id] - Update a question
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.question.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Question not found");
    }

    const body = await request.json();
    const result = updateQuestionSchema.safeParse(body);

    if (!result.success) {
      return badRequest(result.error.issues[0]?.message ?? "Invalid input");
    }

    const { content, category, priority, status, answer } = result.data;

    // If status is changing to ANSWERED and there's an answer, record who answered
    const isAnswering = status === "ANSWERED" && answer;

    const question = await prisma.question.update({
      where: { id },
      data: {
        ...(content !== undefined && { content }),
        ...(category !== undefined && { category }),
        ...(priority !== undefined && { priority }),
        ...(status !== undefined && { status }),
        ...(answer !== undefined && { answer }),
        ...(isAnswering && {
          answeredById: user.id,
          answeredAt: new Date(),
        }),
      },
      include: {
        createdBy: {
          select: { id: true, name: true, image: true },
        },
        answeredBy: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json(question);
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to update question");
  }
}

// DELETE /api/questions/[id] - Delete a question
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await params;

    const existing = await prisma.question.findUnique({
      where: { id },
    });

    if (!existing) {
      return notFound("Question not found");
    }

    await prisma.question.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError(error instanceof Error ? error.message : "Failed to delete question");
  }
}
