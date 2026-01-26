import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db";
import { extractQuestionsFromNotes } from "@/lib/ai/openai";
import { z } from "zod";

const extractSchema = z.object({
  patientId: z.string(),
});

// POST /api/questions/auto-extract - Extract questions from notes using AI
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = extractSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validation.error.errors },
        { status: 400 }
      );
    }

    const { patientId } = validation.data;

    // Check if user has access to this patient
    const patient = await prisma.patient.findFirst({
      where: {
        id: patientId,
        careTeam: {
          some: { userId: session.user.id },
        },
      },
    });

    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    // Get recent notes
    const notes = await prisma.note.findMany({
      where: { patientId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { content: true, createdAt: true },
    });

    if (notes.length === 0) {
      return NextResponse.json({
        questions: [],
        message: "No hay notas para analizar",
      });
    }

    // Extract questions using AI
    const extractedQuestions = await extractQuestionsFromNotes(notes);

    if (extractedQuestions.length === 0) {
      return NextResponse.json({
        questions: [],
        message: "No se encontraron preguntas relevantes",
      });
    }

    // Create questions in the database
    const createdQuestions = await Promise.all(
      extractedQuestions.map((questionText) =>
        prisma.question.create({
          data: {
            patientId,
            question: questionText,
            priority: "MEDIUM",
            status: "PENDING",
            createdById: session.user!.id,
          },
        })
      )
    );

    return NextResponse.json({
      questions: createdQuestions,
      message: `Se extrajeron ${createdQuestions.length} pregunta(s)`,
    });
  } catch (error) {
    console.error("Question extraction error:", error);
    return NextResponse.json(
      { error: "Failed to extract questions" },
      { status: 500 }
    );
  }
}
