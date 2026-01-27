import { describe, it, expect, vi, beforeEach } from "vitest";
import { createVitalCommand } from "../commands/create-vital.command";
import { listVitalsCommand } from "../commands/list-vitals.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/vital.repository", () => ({
  vitalRepository: {
    create: vi.fn(),
    findMany: vi.fn(),
  },
}));

import { vitalRepository } from "../repositories/vital.repository";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("createVitalCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates vital with all fields", async () => {
    const vital = { id: "v-1", type: "TEMPERATURE", value: "37.5" };
    vi.mocked(vitalRepository.create).mockResolvedValue(vital as never);

    const result = await createVitalCommand(
      {
        patientId: "pat-1",
        type: "TEMPERATURE" as never,
        value: "37.5",
        unit: "°C",
        notes: "Normal",
        recordedAt: "2024-06-01T10:00:00.000Z",
      },
      makeContext()
    );

    expect(result).toEqual(vital);
    expect(vitalRepository.create).toHaveBeenCalledWith({
      patientId: "pat-1",
      type: "TEMPERATURE",
      value: "37.5",
      unit: "°C",
      notes: "Normal",
      recordedBy: "user-1",
      recordedAt: new Date("2024-06-01T10:00:00.000Z"),
    });
  });

  it("sets recordedBy from context user", async () => {
    vi.mocked(vitalRepository.create).mockResolvedValue({ id: "v-1" } as never);

    await createVitalCommand(
      { patientId: "pat-1", type: "HEART_RATE" as never, value: "72", unit: "bpm" },
      makeContext()
    );

    expect(vitalRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ recordedBy: "user-1" })
    );
  });

  it("defaults recordedAt to now when omitted", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-06-15T12:00:00.000Z"));

    vi.mocked(vitalRepository.create).mockResolvedValue({ id: "v-1" } as never);

    await createVitalCommand(
      { patientId: "pat-1", type: "OXYGEN" as never, value: "98", unit: "%" },
      makeContext()
    );

    expect(vitalRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ recordedAt: new Date("2024-06-15T12:00:00.000Z") })
    );

    vi.useRealTimers();
  });
});

describe("listVitalsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes type filter and limit", async () => {
    vi.mocked(vitalRepository.findMany).mockResolvedValue([]);

    await listVitalsCommand(
      { patientId: "pat-1", type: "TEMPERATURE", limit: 10 },
      makeContext()
    );

    expect(vitalRepository.findMany).toHaveBeenCalledWith({
      patientId: "pat-1",
      type: "TEMPERATURE",
      take: 10,
    });
  });

  it("returns vitals wrapper", async () => {
    const vitals = [{ id: "v-1" }];
    vi.mocked(vitalRepository.findMany).mockResolvedValue(vitals as never);

    const result = await listVitalsCommand(
      { patientId: "pat-1", limit: 50 },
      makeContext()
    );

    expect(result).toEqual({ vitals });
  });
});
