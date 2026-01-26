import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/db";
import { generateDailyRecap } from "@/lib/ai/openai";
import { z } from "zod";

const recapSchema = z.object({
  patientId: z.string(),
  date: z.string().optional(), // ISO date string, defaults to today
});

// POST /api/recap - Generate daily recap
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = recapSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validation.error.errors },
        { status: 400 }
      );
    }

    const { patientId, date } = validation.data;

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

    // Determine date range
    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Gather all events from the day
    const [notes, vitals, medications, visitors, rounds] = await Promise.all([
      prisma.note.findMany({
        where: {
          patientId,
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
        orderBy: { createdAt: "asc" },
        select: { content: true, type: true, createdAt: true },
      }),
      prisma.vitalSign.findMany({
        where: {
          patientId,
          recordedAt: { gte: startOfDay, lte: endOfDay },
        },
        orderBy: { recordedAt: "asc" },
        select: { type: true, value: true, unit: true, recordedAt: true },
      }),
      prisma.medicationLog.findMany({
        where: {
          medication: { patientId },
          administeredAt: { gte: startOfDay, lte: endOfDay },
        },
        include: { medication: { select: { name: true, dosage: true } } },
        orderBy: { administeredAt: "asc" },
      }),
      prisma.visitor.findMany({
        where: {
          patientId,
          visitedAt: { gte: startOfDay, lte: endOfDay },
        },
        orderBy: { visitedAt: "asc" },
        select: { name: true, relationship: true, visitedAt: true, leftAt: true },
      }),
      prisma.medicalRound.findMany({
        where: {
          patientId,
          scheduledFor: { gte: startOfDay, lte: endOfDay },
        },
        orderBy: { scheduledFor: "asc" },
        select: { doctorName: true, department: true, notes: true, scheduledFor: true },
      }),
    ]);

    // Format events for the AI
    const events: Array<{
      type: string;
      title: string;
      description: string;
      timestamp: Date;
    }> = [];

    notes.forEach((note) => {
      events.push({
        type: "Nota",
        title: note.type,
        description: note.content,
        timestamp: note.createdAt,
      });
    });

    vitals.forEach((vital) => {
      events.push({
        type: "Signo vital",
        title: vital.type,
        description: `${vital.value} ${vital.unit}`,
        timestamp: vital.recordedAt,
      });
    });

    medications.forEach((log) => {
      events.push({
        type: "Medicamento",
        title: log.medication.name,
        description: `${log.medication.dosage}${log.notes ? ` - ${log.notes}` : ""}`,
        timestamp: log.administeredAt,
      });
    });

    visitors.forEach((visitor) => {
      const duration = visitor.leftAt
        ? ` (salió: ${visitor.leftAt.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })})`
        : " (aún presente)";
      events.push({
        type: "Visita",
        title: visitor.name,
        description: `${visitor.relationship ?? "Visitante"}${duration}`,
        timestamp: visitor.visitedAt,
      });
    });

    rounds.forEach((round) => {
      events.push({
        type: "Ronda médica",
        title: round.doctorName,
        description: `${round.department ?? "General"}${round.notes ? `: ${round.notes}` : ""}`,
        timestamp: round.scheduledFor,
      });
    });

    if (events.length === 0) {
      return NextResponse.json({
        recap: null,
        message: "No hay eventos para esta fecha",
        date: targetDate.toISOString(),
      });
    }

    // Sort by timestamp
    events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    // Generate recap using AI
    const recap = await generateDailyRecap(events);

    if (!recap) {
      return NextResponse.json(
        { error: "No se pudo generar el resumen" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      recap,
      eventCount: events.length,
      date: targetDate.toISOString(),
    });
  } catch (error) {
    console.error("Recap generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate recap" },
      { status: 500 }
    );
  }
}
