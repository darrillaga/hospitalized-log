import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMedicationCommand } from "../commands/create-medication.command";
import { listMedicationsCommand } from "../commands/list-medications.command";
import { getMedicationCommand } from "../commands/get-medication.command";
import { updateMedicationCommand } from "../commands/update-medication.command";
import { deleteMedicationCommand } from "../commands/delete-medication.command";
import { createMedicationLogCommand } from "../commands/create-medication-log.command";
import { listMedicationLogsCommand } from "../commands/list-medication-logs.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/medication.repository", () => ({
  medicationRepository: {
    create: vi.fn(),
    findMany: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    createLog: vi.fn(),
    findLogs: vi.fn(),
  },
}));

import { medicationRepository } from "../repositories/medication.repository";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("createMedicationCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates medication with date conversion", async () => {
    const med = { id: "med-1", name: "Aspirin" };
    vi.mocked(medicationRepository.create).mockResolvedValue(med as never);

    const result = await createMedicationCommand(
      {
        patientId: "pat-1",
        name: "Aspirin",
        dosage: "500mg",
        frequency: "daily",
        startDate: "2024-01-01T00:00:00.000Z",
        endDate: "2024-02-01T00:00:00.000Z",
      },
      makeContext()
    );

    expect(result).toEqual(med);
    expect(medicationRepository.create).toHaveBeenCalledWith({
      patientId: "pat-1",
      name: "Aspirin",
      dosage: "500mg",
      frequency: "daily",
      startDate: new Date("2024-01-01T00:00:00.000Z"),
      endDate: new Date("2024-02-01T00:00:00.000Z"),
    });
  });

  it("includes imageUrl when provided", async () => {
    vi.mocked(medicationRepository.create).mockResolvedValue({ id: "med-1" } as never);

    await createMedicationCommand(
      {
        patientId: "pat-1",
        name: "Aspirin",
        dosage: "500mg",
        frequency: "daily",
        startDate: "2024-01-01T00:00:00.000Z",
        imageUrl: "https://example.com/pill.jpg",
      },
      makeContext()
    );

    expect(medicationRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: "https://example.com/pill.jpg" })
    );
  });

  it("sets endDate to null when omitted", async () => {
    vi.mocked(medicationRepository.create).mockResolvedValue({ id: "med-1" } as never);

    await createMedicationCommand(
      {
        patientId: "pat-1",
        name: "X",
        dosage: "10mg",
        frequency: "daily",
        startDate: "2024-01-01T00:00:00.000Z",
      },
      makeContext()
    );

    expect(medicationRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ endDate: null })
    );
  });
});

describe("listMedicationsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes activeOnly=true when active is 'true'", async () => {
    vi.mocked(medicationRepository.findMany).mockResolvedValue([]);

    await listMedicationsCommand({ patientId: "pat-1", active: "true" }, makeContext());

    expect(medicationRepository.findMany).toHaveBeenCalledWith({
      patientId: "pat-1",
      activeOnly: true,
    });
  });

  it("defaults activeOnly to false", async () => {
    vi.mocked(medicationRepository.findMany).mockResolvedValue([]);

    await listMedicationsCommand({ patientId: "pat-1" }, makeContext());

    expect(medicationRepository.findMany).toHaveBeenCalledWith({
      patientId: "pat-1",
      activeOnly: false,
    });
  });

  it("returns medications wrapper", async () => {
    const meds = [{ id: "m1" }];
    vi.mocked(medicationRepository.findMany).mockResolvedValue(meds as never);

    const result = await listMedicationsCommand({ patientId: "pat-1" }, makeContext());

    expect(result).toEqual({ medications: meds });
  });
});

describe("getMedicationCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns medication when found", async () => {
    const med = { id: "med-1", name: "Aspirin" };
    vi.mocked(medicationRepository.findById).mockResolvedValue(med as never);

    const result = await getMedicationCommand({ id: "med-1" }, makeContext());

    expect(result).toEqual(med);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue(null);

    await expect(getMedicationCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Medication not found"
    );
  });
});

describe("updateMedicationCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and updates", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    const updated = { id: "med-1", name: "Updated" };
    vi.mocked(medicationRepository.update).mockResolvedValue(updated as never);

    const result = await updateMedicationCommand({ id: "med-1", name: "Updated" }, makeContext());

    expect(result).toEqual(updated);
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue(null);

    await expect(updateMedicationCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Medication not found"
    );
  });

  it("handles date conversions", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    vi.mocked(medicationRepository.update).mockResolvedValue({ id: "med-1" } as never);

    await updateMedicationCommand(
      {
        id: "med-1",
        startDate: "2024-06-01T00:00:00.000Z",
        endDate: null,
      },
      makeContext()
    );

    expect(medicationRepository.update).toHaveBeenCalledWith(
      "med-1",
      expect.objectContaining({
        startDate: new Date("2024-06-01T00:00:00.000Z"),
        endDate: null,
      })
    );
  });

  it("converts endDate string to Date when provided", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    vi.mocked(medicationRepository.update).mockResolvedValue({ id: "med-1" } as never);

    await updateMedicationCommand(
      { id: "med-1", endDate: "2024-12-31T00:00:00.000Z" },
      makeContext()
    );

    expect(medicationRepository.update).toHaveBeenCalledWith(
      "med-1",
      expect.objectContaining({ endDate: new Date("2024-12-31T00:00:00.000Z") })
    );
  });

  it("handles partial update without dates", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    vi.mocked(medicationRepository.update).mockResolvedValue({ id: "med-1" } as never);

    await updateMedicationCommand({ id: "med-1", name: "New" }, makeContext());

    expect(medicationRepository.update).toHaveBeenCalledWith("med-1", { name: "New" });
  });
});

describe("deleteMedicationCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and deletes", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    vi.mocked(medicationRepository.delete).mockResolvedValue(undefined as never);

    const result = await deleteMedicationCommand({ id: "med-1" }, makeContext());

    expect(result).toEqual({ success: true });
  });

  it("throws NotFoundError when missing", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue(null);

    await expect(deleteMedicationCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Medication not found"
    );
  });
});

describe("createMedicationLogCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks medication existence and creates log", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    const log = { id: "log-1" };
    vi.mocked(medicationRepository.createLog).mockResolvedValue(log as never);

    const result = await createMedicationLogCommand(
      { id: "med-1", notes: "Given with food" },
      makeContext()
    );

    expect(result).toEqual(log);
    expect(medicationRepository.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        medicationId: "med-1",
        administeredBy: "user-1",
        notes: "Given with food",
      })
    );
  });

  it("throws NotFoundError when medication missing", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue(null);

    await expect(createMedicationLogCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Medication not found"
    );
  });

  it("uses provided administeredAt", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    vi.mocked(medicationRepository.createLog).mockResolvedValue({ id: "log-1" } as never);

    await createMedicationLogCommand(
      { id: "med-1", administeredAt: "2024-06-01T12:00:00.000Z" },
      makeContext()
    );

    expect(medicationRepository.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        administeredAt: new Date("2024-06-01T12:00:00.000Z"),
      })
    );
  });

  it("defaults administeredAt to now", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-06-15T10:00:00.000Z"));

    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    vi.mocked(medicationRepository.createLog).mockResolvedValue({ id: "log-1" } as never);

    await createMedicationLogCommand({ id: "med-1" }, makeContext());

    expect(medicationRepository.createLog).toHaveBeenCalledWith(
      expect.objectContaining({
        administeredAt: new Date("2024-06-15T10:00:00.000Z"),
      })
    );

    vi.useRealTimers();
  });
});

describe("listMedicationLogsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("checks existence and returns logs", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue({ id: "med-1" } as never);
    const logs = [{ id: "log-1" }];
    vi.mocked(medicationRepository.findLogs).mockResolvedValue(logs as never);

    const result = await listMedicationLogsCommand({ id: "med-1" }, makeContext());

    expect(result).toEqual({ logs });
  });

  it("throws NotFoundError when medication missing", async () => {
    vi.mocked(medicationRepository.findById).mockResolvedValue(null);

    await expect(listMedicationLogsCommand({ id: "missing" }, makeContext())).rejects.toThrow(
      "Medication not found"
    );
  });
});
