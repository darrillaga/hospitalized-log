import { describe, it, expect, vi, beforeEach } from "vitest";
import { tryCommonQuestion } from "../services/common-questions.service";

vi.mock("@/lib/db", () => ({
  prisma: {
    patient: { findUnique: vi.fn() },
    medication: { findMany: vi.fn() },
    vitalSign: { findMany: vi.fn() },
    medicalRound: { findFirst: vi.fn() },
  },
}));

vi.mock("@/lib/ai/openai", () => ({
  StructuredAnswerResponse: {},
}));

import { prisma } from "@/lib/db";

describe("tryCommonQuestion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ----------------------------------------------------------------
  // Pattern 1: Days hospitalized
  // ----------------------------------------------------------------
  describe("days hospitalized pattern", () => {
    it("returns days count when patient is found", async () => {
      const admissionDate = new Date();
      admissionDate.setDate(admissionDate.getDate() - 3);

      vi.mocked(prisma.patient.findUnique).mockResolvedValue({
        name: "Juan",
        admissionDate,
      } as never);

      const result = await tryCommonQuestion("cuantos dias hospitalizado", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("Juan");
      expect(result!.answer).toContain("3");
      expect(result!.confidence).toBe("high");
      expect(result!.citations).toEqual([]);
    });

    it("returns null when patient is not found", async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue(null);

      const result = await tryCommonQuestion("cuantos dias hospitalizado", "p1");

      expect(result).toBeNull();
    });

    it("uses singular 'día' when hospitalized for exactly 1 day", async () => {
      const admissionDate = new Date();
      admissionDate.setDate(admissionDate.getDate() - 1);

      vi.mocked(prisma.patient.findUnique).mockResolvedValue({
        name: "Ana",
        admissionDate,
      } as never);

      const result = await tryCommonQuestion("cuantos dias hospitalizado", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("1 día hospitalizado");
      expect(result!.answer).not.toContain("días");
    });
  });

  // ----------------------------------------------------------------
  // Pattern 2: Medications
  // ----------------------------------------------------------------
  describe("medications pattern", () => {
    it("returns medication list when medications exist", async () => {
      vi.mocked(prisma.medication.findMany).mockResolvedValue([
        { name: "Paracetamol", dosage: "500mg", frequency: "Cada 8 horas" },
        { name: "Ibuprofeno", dosage: "400mg", frequency: "Cada 12 horas" },
      ] as never);

      const result = await tryCommonQuestion("que medicamentos toma", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("Paracetamol");
      expect(result!.answer).toContain("500mg");
      expect(result!.answer).toContain("Cada 8 horas");
      expect(result!.answer).toContain("Ibuprofeno");
      expect(result!.confidence).toBe("high");
    });

    it("returns no-medications message when none exist", async () => {
      vi.mocked(prisma.medication.findMany).mockResolvedValue([]);

      const result = await tryCommonQuestion("que medicamentos toma", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("No hay medicamentos activos");
      expect(result!.confidence).toBe("high");
    });
  });

  // ----------------------------------------------------------------
  // Pattern 3: Vital signs
  // ----------------------------------------------------------------
  describe("vital signs pattern", () => {
    it("returns vital signs when they exist", async () => {
      const recordedAt = new Date("2024-06-15T10:00:00.000Z");
      vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([
        { type: "Presion arterial", value: "120/80", unit: "mmHg", recordedAt },
        { type: "Temperatura", value: "36.5", unit: "C", recordedAt },
      ] as never);

      const result = await tryCommonQuestion("signos vitales", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("Presion arterial");
      expect(result!.answer).toContain("120/80");
      expect(result!.answer).toContain("mmHg");
      expect(result!.answer).toContain("Temperatura");
      expect(result!.confidence).toBe("high");
    });

    it("returns no-vitals message when none exist", async () => {
      vi.mocked(prisma.vitalSign.findMany).mockResolvedValue([]);

      const result = await tryCommonQuestion("signos vitales", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("No hay signos vitales registrados");
      expect(result!.confidence).toBe("high");
    });
  });

  // ----------------------------------------------------------------
  // Pattern 4: Room information
  // ----------------------------------------------------------------
  describe("room information pattern", () => {
    it("returns room and floor when both are available", async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue({
        name: "Maria",
        roomNumber: "301",
        floor: "3",
      } as never);

      const result = await tryCommonQuestion("que habitacion esta", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("Maria");
      expect(result!.answer).toContain("301");
      expect(result!.answer).toContain("Piso: 3");
      expect(result!.confidence).toBe("high");
    });

    it("returns only room when floor is not available", async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue({
        name: "Maria",
        roomNumber: "301",
        floor: null,
      } as never);

      const result = await tryCommonQuestion("que habitacion esta", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("301");
      expect(result!.answer).not.toContain("Piso");
    });

    it("returns no-room message when neither room nor floor exists", async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue({
        name: "Maria",
        roomNumber: null,
        floor: null,
      } as never);

      const result = await tryCommonQuestion("que habitacion esta", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("No hay información de habitación");
      expect(result!.confidence).toBe("high");
    });

    it("returns null when patient is not found", async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue(null);

      const result = await tryCommonQuestion("que habitacion esta", "p1");

      expect(result).toBeNull();
    });
  });

  // ----------------------------------------------------------------
  // Pattern 5: Hospital information
  // ----------------------------------------------------------------
  describe("hospital information pattern", () => {
    it("returns hospital name when patient is found", async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue({
        name: "Carlos",
        hospital: "Hospital Central",
      } as never);

      const result = await tryCommonQuestion("en que hospital esta", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("Carlos");
      expect(result!.answer).toContain("Hospital Central");
      expect(result!.confidence).toBe("high");
    });

    it("returns null when patient is not found", async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue(null);

      const result = await tryCommonQuestion("en que hospital esta", "p1");

      expect(result).toBeNull();
    });
  });

  // ----------------------------------------------------------------
  // Pattern 6: Next medical round
  // ----------------------------------------------------------------
  describe("next medical round pattern", () => {
    it("returns next round info when one is scheduled", async () => {
      const scheduledAt = new Date("2025-01-30T14:00:00.000Z");
      vi.mocked(prisma.medicalRound.findFirst).mockResolvedValue({
        doctorName: "Dr. Lopez",
        specialty: "Cardiologia",
        scheduledAt,
      } as never);

      const result = await tryCommonQuestion("proxima ronda medica", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("Dr. Lopez");
      expect(result!.answer).toContain("Cardiologia");
      expect(result!.confidence).toBe("high");
    });

    it("returns no-rounds message when none are scheduled", async () => {
      vi.mocked(prisma.medicalRound.findFirst).mockResolvedValue(null);

      const result = await tryCommonQuestion("proxima ronda medica", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("No hay rondas médicas programadas");
      expect(result!.confidence).toBe("high");
    });

    it("returns no-rounds message when round has no scheduledAt", async () => {
      vi.mocked(prisma.medicalRound.findFirst).mockResolvedValue({
        doctorName: "Dr. Lopez",
        specialty: null,
        scheduledAt: null,
      } as never);

      const result = await tryCommonQuestion("proxima ronda medica", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("No hay rondas médicas programadas");
    });

    it("returns round info with specialty when available", async () => {
      const scheduledAt = new Date("2025-01-30T14:00:00.000Z");
      vi.mocked(prisma.medicalRound.findFirst).mockResolvedValue({
        doctorName: "Dr. Perez",
        specialty: "Neurologia",
        scheduledAt,
      } as never);

      const result = await tryCommonQuestion("proxima ronda medica", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("Dr. Perez");
      expect(result!.answer).toContain("Neurologia");
    });

    it("returns round info without specialty when not available", async () => {
      const scheduledAt = new Date("2025-01-30T14:00:00.000Z");
      vi.mocked(prisma.medicalRound.findFirst).mockResolvedValue({
        doctorName: "Dr. Perez",
        specialty: null,
        scheduledAt,
      } as never);

      const result = await tryCommonQuestion("proxima ronda medica", "p1");

      expect(result).not.toBeNull();
      expect(result!.answer).toContain("Dr. Perez");
      expect(result!.answer).not.toContain("(null)");
    });
  });

  // ----------------------------------------------------------------
  // Non-matching question
  // ----------------------------------------------------------------
  it("returns null for a non-matching question", async () => {
    const result = await tryCommonQuestion("cual es el sentido de la vida", "p1");

    expect(result).toBeNull();
  });

  // ----------------------------------------------------------------
  // Accent-insensitive matching
  // ----------------------------------------------------------------
  it("matches accent-insensitive input", async () => {
    vi.mocked(prisma.patient.findUnique).mockResolvedValue({
      name: "Ana",
      roomNumber: "102",
      floor: "1",
    } as never);

    const result = await tryCommonQuestion("qué habitación está", "p1");

    expect(result).not.toBeNull();
    expect(result!.answer).toContain("Ana");
    expect(result!.answer).toContain("102");
  });
});
