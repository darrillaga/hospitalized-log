import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db";
import { answerPatientQuestion } from "@/lib/ai/openai";
import { z } from "zod";

const chatSchema = z.object({
  patientId: z.string(),
  question: z.string().min(1).max(1000),
});

// POST /api/chat - Ask a question about the patient
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = chatSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validation.error.errors },
        { status: 400 }
      );
    }

    const { patientId, question } = validation.data;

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

    // Gather context from various sources
    const [notes, vitals, medications, rounds] = await Promise.all([
      prisma.note.findMany({
        where: { patientId },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { content: true, type: true, createdAt: true },
      }),
      prisma.vitalSign.findMany({
        where: { patientId },
        orderBy: { recordedAt: "desc" },
        take: 10,
        select: { type: true, value: true, unit: true, notes: true, recordedAt: true },
      }),
      prisma.medication.findMany({
        where: { patientId, active: true },
        select: { name: true, dosage: true, frequency: true, instructions: true },
      }),
      prisma.medicalRound.findMany({
        where: { patientId },
        orderBy: { scheduledFor: "desc" },
        take: 5,
        select: { doctorName: true, department: true, notes: true, scheduledFor: true },
      }),
    ]);

    // Format context for the AI
    const context: Array<{ type: string; content: string; timestamp: Date }> = [];

    notes.forEach((note) => {
      context.push({
        type: `Nota (${note.type})`,
        content: note.content,
        timestamp: note.createdAt,
      });
    });

    vitals.forEach((vital) => {
      context.push({
        type: "Signo vital",
        content: `${vital.type}: ${vital.value} ${vital.unit}${vital.notes ? ` - ${vital.notes}` : ""}`,
        timestamp: vital.recordedAt,
      });
    });

    medications.forEach((med) => {
      context.push({
        type: "Medicamento activo",
        content: `${med.name} ${med.dosage} - ${med.frequency}${med.instructions ? `. ${med.instructions}` : ""}`,
        timestamp: new Date(),
      });
    });

    rounds.forEach((round) => {
      context.push({
        type: "Ronda médica",
        content: `${round.doctorName} (${round.department ?? "General"})${round.notes ? `: ${round.notes}` : ""}`,
        timestamp: round.scheduledFor,
      });
    });

    // Sort by timestamp
    context.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // Get AI response
    const result = await answerPatientQuestion(question, context);

    if (!result) {
      return NextResponse.json(
        { error: "No se pudo procesar la pregunta. Intenta de nuevo." },
        { status: 500 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Failed to process question" },
      { status: 500 }
    );
  }
}
