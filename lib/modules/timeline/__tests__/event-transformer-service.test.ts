import { describe, it, expect } from "vitest";
import {
  transformNotes,
  transformRounds,
  transformMedicationLogs,
  transformVitals,
  transformVisitors,
  transformQuestions,
} from "../services/event-transformer.service";

describe("transformNotes", () => {
  it("transforms notes with correct fields", () => {
    const notes = [
      {
        id: "n-1",
        content: "Patient resting",
        type: "TEXT",
        createdAt: new Date("2024-06-15T10:00:00Z"),
        author: { name: "Nurse", image: null },
      },
    ];

    const result = transformNotes(notes);

    expect(result).toEqual([
      {
        id: "n-1",
        type: "note",
        title: "Nota",
        description: "Patient resting",
        timestamp: "2024-06-15T10:00:00.000Z",
        author: { name: "Nurse", image: null },
        isVoice: false,
      },
    ]);
  });

  it("sets isVoice=true for VOICE type", () => {
    const notes = [
      {
        id: "n-1",
        content: "Voice note",
        type: "VOICE",
        createdAt: new Date("2024-06-15T10:00:00Z"),
        author: { name: "Doc", image: null },
      },
    ];

    const result = transformNotes(notes);

    expect(result[0].isVoice).toBe(true);
  });

  it("returns empty array for empty input", () => {
    expect(transformNotes([])).toEqual([]);
  });
});

describe("transformRounds", () => {
  it("shows 'Ronda completada' when completedAt exists", () => {
    const rounds = [
      {
        id: "r-1",
        doctorName: "Dr. Smith",
        specialty: "Cardiology",
        notes: "All good",
        scheduledAt: new Date("2024-06-15T10:00:00Z"),
        completedAt: new Date("2024-06-15T11:00:00Z"),
        createdAt: new Date("2024-06-15T09:00:00Z"),
        createdBy: { name: "Admin", image: null },
      },
    ];

    const result = transformRounds(rounds);

    expect(result[0].title).toBe("Ronda completada");
    expect(result[0].timestamp).toBe("2024-06-15T11:00:00.000Z");
  });

  it("shows 'Ronda programada' when not completed", () => {
    const rounds = [
      {
        id: "r-1",
        doctorName: "Dr. Smith",
        specialty: null,
        notes: "Scheduled",
        scheduledAt: new Date("2024-06-15T10:00:00Z"),
        completedAt: null,
        createdAt: new Date("2024-06-15T09:00:00Z"),
        createdBy: { name: "Admin", image: null },
      },
    ];

    const result = transformRounds(rounds);

    expect(result[0].title).toBe("Ronda programada");
    expect(result[0].timestamp).toBe("2024-06-15T10:00:00.000Z");
  });

  it("uses createdAt as fallback timestamp", () => {
    const rounds = [
      {
        id: "r-1",
        doctorName: "Dr. X",
        specialty: null,
        notes: "N",
        scheduledAt: null,
        completedAt: null,
        createdAt: new Date("2024-06-15T09:00:00Z"),
        createdBy: { name: "A", image: null },
      },
    ];

    const result = transformRounds(rounds);

    expect(result[0].timestamp).toBe("2024-06-15T09:00:00.000Z");
  });

  it("includes doctor and specialty in metadata", () => {
    const rounds = [
      {
        id: "r-1",
        doctorName: "Dr. Smith",
        specialty: "Neuro",
        notes: "N",
        scheduledAt: null,
        completedAt: null,
        createdAt: new Date(),
        createdBy: { name: "A", image: null },
      },
    ];

    const result = transformRounds(rounds);

    expect(result[0].metadata).toEqual({
      "Médico": "Dr. Smith",
      Especialidad: "Neuro",
    });
  });

  it("omits specialty from metadata when null", () => {
    const rounds = [
      {
        id: "r-1",
        doctorName: "Dr. X",
        specialty: null,
        notes: "N",
        scheduledAt: null,
        completedAt: null,
        createdAt: new Date(),
        createdBy: { name: "A", image: null },
      },
    ];

    const result = transformRounds(rounds);

    expect(result[0].metadata).toEqual({ "Médico": "Dr. X" });
  });
});

describe("transformMedicationLogs", () => {
  it("includes medication name in title", () => {
    const logs = [
      {
        id: "ml-1",
        notes: "Given with food",
        administeredAt: new Date("2024-06-15T10:00:00Z"),
        medication: { name: "Aspirin", dosage: "500mg", frequency: "daily" },
        administeredByUser: { name: "Nurse", image: null },
      },
    ];

    const result = transformMedicationLogs(logs);

    expect(result[0].title).toBe("Medicamento administrado: Aspirin");
    expect(result[0].description).toBe("Given with food");
  });

  it("falls back to dosage description when no notes", () => {
    const logs = [
      {
        id: "ml-1",
        notes: null,
        administeredAt: new Date("2024-06-15T10:00:00Z"),
        medication: { name: "Aspirin", dosage: "500mg", frequency: "daily" },
        administeredByUser: { name: "Nurse", image: null },
      },
    ];

    const result = transformMedicationLogs(logs);

    expect(result[0].description).toBe("Dosis: 500mg");
  });

  it("includes dosage and frequency in metadata", () => {
    const logs = [
      {
        id: "ml-1",
        notes: null,
        administeredAt: new Date(),
        medication: { name: "X", dosage: "10mg", frequency: "twice daily" },
        administeredByUser: { name: "N", image: null },
      },
    ];

    const result = transformMedicationLogs(logs);

    expect(result[0].metadata).toEqual({
      Dosis: "10mg",
      Frecuencia: "twice daily",
    });
  });
});

describe("transformVitals", () => {
  it("maps known vital types to Spanish names", () => {
    const vitals = [
      {
        id: "v-1",
        type: "BLOOD_PRESSURE",
        value: "120/80",
        unit: "mmHg",
        notes: null,
        recordedAt: new Date(),
        recordedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVitals(vitals);

    expect(result[0].title).toBe("Presión arterial");
  });

  it("falls back to raw type when unknown", () => {
    const vitals = [
      {
        id: "v-1",
        type: "UNKNOWN_TYPE",
        value: "42",
        unit: "x",
        notes: null,
        recordedAt: new Date(),
        recordedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVitals(vitals);

    expect(result[0].title).toBe("UNKNOWN_TYPE");
  });

  it("uses notes as description when available", () => {
    const vitals = [
      {
        id: "v-1",
        type: "TEMPERATURE",
        value: "38.5",
        unit: "°C",
        notes: "Slightly elevated",
        recordedAt: new Date(),
        recordedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVitals(vitals);

    expect(result[0].description).toBe("Slightly elevated");
  });

  it("uses value+unit as fallback description", () => {
    const vitals = [
      {
        id: "v-1",
        type: "HEART_RATE",
        value: "72",
        unit: "bpm",
        notes: null,
        recordedAt: new Date(),
        recordedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVitals(vitals);

    expect(result[0].description).toBe("72 bpm");
  });

  it("includes value and unit in metadata", () => {
    const vitals = [
      {
        id: "v-1",
        type: "OXYGEN",
        value: "98",
        unit: "%",
        notes: null,
        recordedAt: new Date(),
        recordedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVitals(vitals);

    expect(result[0].metadata).toEqual({ Valor: "98 %" });
  });
});

describe("transformVisitors", () => {
  it("includes visitor name in title", () => {
    const visitors = [
      {
        id: "vis-1",
        name: "Jane",
        relationship: "Daughter",
        notes: null,
        visitedAt: new Date(),
        leftAt: null,
        loggedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVisitors(visitors);

    expect(result[0].title).toBe("Visita: Jane");
  });

  it("includes relationship in description when no notes", () => {
    const visitors = [
      {
        id: "vis-1",
        name: "Jane",
        relationship: "Daughter",
        notes: null,
        visitedAt: new Date(),
        leftAt: null,
        loggedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVisitors(visitors);

    expect(result[0].description).toContain("Daughter");
  });

  it("uses notes as description when available", () => {
    const visitors = [
      {
        id: "vis-1",
        name: "Jane",
        relationship: null,
        notes: "Brought flowers",
        visitedAt: new Date(),
        leftAt: null,
        loggedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVisitors(visitors);

    expect(result[0].description).toBe("Brought flowers");
  });

  it("includes leftAt in metadata when present", () => {
    const visitors = [
      {
        id: "vis-1",
        name: "Jane",
        relationship: null,
        notes: null,
        visitedAt: new Date(),
        leftAt: new Date("2024-06-15T16:30:00Z"),
        loggedByUser: { name: "N", image: null },
      },
    ];

    const result = transformVisitors(visitors);

    expect(result[0].metadata).toHaveProperty("Salida");
  });
});

describe("transformQuestions", () => {
  it("maps status to Spanish name in title", () => {
    const questions = [
      {
        id: "q-1",
        content: "When to eat?",
        status: "PENDING",
        priority: "HIGH",
        createdAt: new Date(),
        createdBy: { name: "N", image: null },
      },
    ];

    const result = transformQuestions(questions);

    expect(result[0].title).toBe("Pregunta Pendiente");
  });

  it("includes status and priority in metadata", () => {
    const questions = [
      {
        id: "q-1",
        content: "Test?",
        status: "ANSWERED",
        priority: "LOW",
        createdAt: new Date(),
        createdBy: { name: "N", image: null },
      },
    ];

    const result = transformQuestions(questions);

    expect(result[0].metadata).toEqual({
      Estado: "Respondida",
      Prioridad: "LOW",
    });
  });

  it("falls back to raw status when unknown", () => {
    const questions = [
      {
        id: "q-1",
        content: "?",
        status: "CUSTOM",
        priority: "MEDIUM",
        createdAt: new Date(),
        createdBy: { name: "N", image: null },
      },
    ];

    const result = transformQuestions(questions);

    expect(result[0].title).toBe("Pregunta CUSTOM");
  });
});
