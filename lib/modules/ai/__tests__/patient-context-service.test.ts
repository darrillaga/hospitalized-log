import { describe, it, expect, vi, beforeEach } from "vitest";
import { gatherPatientContext, gatherDayEvents } from "../services/patient-context.service";

vi.mock("@/lib/db", () => ({
  prisma: {
    patient: { findUnique: vi.fn() },
    note: { findMany: vi.fn() },
    vitalSign: { findMany: vi.fn() },
    medication: { findMany: vi.fn() },
    medicalRound: { findMany: vi.fn() },
    medicationLog: { findMany: vi.fn() },
    visitor: { findMany: vi.fn() },
  },
}));

import { prisma } from "@/lib/db";

describe("gatherPatientContext", () => {
  beforeEach(() => vi.clearAllMocks());

  it("transforms notes into context entries", async () => {
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.note.findMany).mockResolvedValue([
      { content: "Patient resting", type: "TEXT", createdAt: new Date("2024-06-15T10:00:00Z") },
    ] as never);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medication.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([]);

    const result = await gatherPatientContext("pat-1");

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      type: "Nota (TEXT)",
      content: "Patient resting",
      timestamp: new Date("2024-06-15T10:00:00Z"),
    });
  });

  it("transforms vitals into context entries", async () => {
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.note.findMany).mockResolvedValue([]);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([
      {
        type: "TEMPERATURE",
        value: "37.5",
        unit: "°C",
        notes: "Normal",
        recordedAt: new Date("2024-06-15T09:00:00Z"),
      },
    ] as never);
    vi.mocked(prisma.medication.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([]);

    const result = await gatherPatientContext("pat-1");

    expect(result[0].type).toBe("Signo vital");
    expect(result[0].content).toContain("37.5 °C");
    expect(result[0].content).toContain("Normal");
  });

  it("transforms medications into context entries", async () => {
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.note.findMany).mockResolvedValue([]);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medication.findMany).mockResolvedValue([
      { name: "Aspirin", dosage: "500mg", frequency: "daily" },
    ] as never);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([]);

    const result = await gatherPatientContext("pat-1");

    expect(result[0].type).toBe("Medicamento activo");
    expect(result[0].content).toContain("Aspirin");
    expect(result[0].content).toContain("500mg");
  });

  it("transforms rounds into context entries", async () => {
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.note.findMany).mockResolvedValue([]);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medication.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([
      {
        doctorName: "Dr. Smith",
        specialty: "Cardiology",
        notes: "All good",
        scheduledAt: new Date("2024-06-15T11:00:00Z"),
      },
    ] as never);

    const result = await gatherPatientContext("pat-1");

    expect(result[0].type).toBe("Ronda medica");
    expect(result[0].content).toContain("Dr. Smith");
    expect(result[0].content).toContain("Cardiology");
    expect(result[0].content).toContain("All good");
  });

  it("sorts entries by timestamp descending", async () => {
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.note.findMany).mockResolvedValue([
      { content: "Note 1", type: "TEXT", createdAt: new Date("2024-06-15T08:00:00Z") },
      { content: "Note 2", type: "TEXT", createdAt: new Date("2024-06-15T12:00:00Z") },
    ] as never);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([
      {
        type: "TEMPERATURE",
        value: "37",
        unit: "°C",
        notes: null,
        recordedAt: new Date("2024-06-15T10:00:00Z"),
      },
    ] as never);
    vi.mocked(prisma.medication.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([]);

    const result = await gatherPatientContext("pat-1");

    expect(result[0].content).toBe("Note 2");
    expect(result[1].type).toBe("Signo vital");
    expect(result[2].content).toBe("Note 1");
  });
});

describe("gatherDayEvents", () => {
  beforeEach(() => vi.clearAllMocks());

  it("gathers all event types for a day", async () => {
    const date = new Date("2024-06-15");
    vi.mocked(prisma.note.findMany).mockResolvedValue([
      { content: "Morning note", type: "TEXT", createdAt: new Date("2024-06-15T08:00:00Z") },
    ] as never);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([
      {
        type: "TEMPERATURE",
        value: "37",
        unit: "°C",
        recordedAt: new Date("2024-06-15T09:00:00Z"),
      },
    ] as never);
    vi.mocked(prisma.medicationLog.findMany).mockResolvedValue([
      {
        medication: { name: "Aspirin", dosage: "500mg" },
        notes: null,
        administeredAt: new Date("2024-06-15T10:00:00Z"),
      },
    ] as never);
    vi.mocked(prisma.visitor.findMany).mockResolvedValue([
      {
        name: "Jane",
        relationship: "Daughter",
        visitedAt: new Date("2024-06-15T14:00:00Z"),
        leftAt: null,
      },
    ] as never);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([
      {
        doctorName: "Dr. X",
        specialty: null,
        notes: null,
        scheduledAt: new Date("2024-06-15T11:00:00Z"),
        completedAt: null,
      },
    ] as never);

    const result = await gatherDayEvents("pat-1", date);

    expect(result).toHaveLength(5);
    expect(result.map((e) => e.type)).toEqual(
      expect.arrayContaining(["Nota", "Signo vital", "Medicamento", "Visita", "Ronda medica"])
    );
  });

  it("sorts events ascending by timestamp", async () => {
    vi.mocked(prisma.note.findMany).mockResolvedValue([
      { content: "Late note", type: "TEXT", createdAt: new Date("2024-06-15T16:00:00Z") },
      { content: "Early note", type: "TEXT", createdAt: new Date("2024-06-15T06:00:00Z") },
    ] as never);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicationLog.findMany).mockResolvedValue([]);
    vi.mocked(prisma.visitor.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([]);

    const result = await gatherDayEvents("pat-1", new Date("2024-06-15"));

    expect(result[0].description).toBe("Early note");
    expect(result[1].description).toBe("Late note");
  });

  it("sets date boundaries correctly", async () => {
    vi.mocked(prisma.note.findMany).mockResolvedValue([]);
    vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicationLog.findMany).mockResolvedValue([]);
    vi.mocked(prisma.visitor.findMany).mockResolvedValue([]);
    vi.mocked(prisma.medicalRound.findMany).mockResolvedValue([]);

    await gatherDayEvents("pat-1", new Date("2024-06-15"));

    const noteCall = vi.mocked(prisma.note.findMany).mock.calls[0][0] as {
      where: { createdAt: { gte: Date; lte: Date } };
    };
    const gte = noteCall.where.createdAt.gte;
    const lte = noteCall.where.createdAt.lte;

    expect(gte.getHours()).toBe(0);
    expect(gte.getMinutes()).toBe(0);
    expect(lte.getHours()).toBe(23);
    expect(lte.getMinutes()).toBe(59);
  });
});
