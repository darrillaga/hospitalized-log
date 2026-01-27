import { describe, it, expect, vi, beforeEach } from "vitest";
import { createPatientCommand } from "../commands/create-patient.command";
import { getPatientCommand } from "../commands/get-patient.command";
import { updatePatientCommand } from "../commands/update-patient.command";
import { deletePatientCommand } from "../commands/delete-patient.command";
import { listPatientsCommand } from "../commands/list-patients.command";
import { getPrimaryPatientCommand } from "../commands/get-primary-patient.command";
import { updatePrimaryPatientCommand } from "../commands/update-primary-patient.command";
import { createContactCommand } from "../commands/create-contact.command";
import { deleteContactCommand } from "../commands/delete-contact.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/patient.repository", () => ({
  patientRepository: {
    canCreatePatient: vi.fn(),
    createPatientWithOwner: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    reassignPrimaryAfterDelete: vi.fn(),
    findUserPatients: vi.fn(),
    findPrimaryPatientId: vi.fn(),
    setPrimaryPatient: vi.fn(),
    getUserPatientAccess: vi.fn(),
    createContact: vi.fn(),
    findContactById: vi.fn(),
    deleteContact: vi.fn(),
  },
}));

vi.mock("@/lib/api-utils", () => ({
  validatePatientAccess: vi.fn(),
}));

import { patientRepository } from "../repositories/patient.repository";
import { validatePatientAccess } from "@/lib/api-utils";

function makeContext(overrides?: Partial<CommandContext>): CommandContext {
  return {
    user: {
      id: "user-1",
      email: "test@test.com",
      name: "Test",
      image: null,
      role: "USER" as const,
    },
    patientAccess: null,
    ...overrides,
  };
}

function makeContextWithAccess(): CommandContext {
  return makeContext({
    patientAccess: {
      patientId: "pat-1",
      role: "OWNER",
      isPrimary: true,
      patient: { id: "pat-1", name: "Patient" } as never,
    },
  });
}

describe("createPatientCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a patient and returns OWNER + isPrimary", async () => {
    vi.mocked(patientRepository.canCreatePatient).mockResolvedValue({
      canCreate: true,
      currentCount: 0,
      maxPatients: 1,
    });
    const mockPatient = { id: "pat-1", name: "John", hospital: "H" };
    vi.mocked(patientRepository.createPatientWithOwner).mockResolvedValue(mockPatient as never);

    const result = await createPatientCommand(
      { name: "John", hospital: "H", admissionDate: "2024-01-01T00:00:00.000Z" },
      makeContext()
    );

    expect(result).toEqual({ ...mockPatient, role: "OWNER", isPrimary: true });
    expect(patientRepository.createPatientWithOwner).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "John",
        hospital: "H",
        admissionDate: expect.any(Date),
      }),
      "user-1"
    );
  });

  it("throws ForbiddenError when limit reached", async () => {
    vi.mocked(patientRepository.canCreatePatient).mockResolvedValue({
      canCreate: false,
      currentCount: 1,
      maxPatients: 1,
    });

    await expect(
      createPatientCommand(
        { name: "John", hospital: "H", admissionDate: "2024-01-01T00:00:00.000Z" },
        makeContext()
      )
    ).rejects.toThrow("Patient limit reached");
  });

  it("converts admissionDate string to Date", async () => {
    vi.mocked(patientRepository.canCreatePatient).mockResolvedValue({
      canCreate: true,
      currentCount: 0,
      maxPatients: 1,
    });
    vi.mocked(patientRepository.createPatientWithOwner).mockResolvedValue({ id: "p1" } as never);

    await createPatientCommand(
      { name: "X", hospital: "H", admissionDate: "2024-06-15T10:00:00.000Z" },
      makeContext()
    );

    expect(patientRepository.createPatientWithOwner).toHaveBeenCalledWith(
      expect.objectContaining({ admissionDate: new Date("2024-06-15T10:00:00.000Z") }),
      "user-1"
    );
  });
});

describe("getPatientCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns patient with access info", async () => {
    const patient = { id: "pat-1", name: "John" };
    vi.mocked(patientRepository.findById).mockResolvedValue(patient as never);

    const result = await getPatientCommand({ patientId: "pat-1" }, makeContextWithAccess());

    expect(result).toEqual({ ...patient, role: "OWNER", isPrimary: true });
  });

  it("throws NotFoundError when patient missing", async () => {
    vi.mocked(patientRepository.findById).mockResolvedValue(null);

    await expect(
      getPatientCommand({ patientId: "missing" }, makeContext())
    ).rejects.toThrow("Patient not found");
  });
});

describe("updatePatientCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("updates patient fields", async () => {
    const updated = { id: "pat-1", name: "Jane", hospital: "H2" };
    vi.mocked(patientRepository.update).mockResolvedValue(updated as never);
    vi.mocked(patientRepository.getUserPatientAccess).mockResolvedValue({
      role: "OWNER",
      isPrimary: true,
    } as never);

    const result = await updatePatientCommand(
      { patientId: "pat-1", name: "Jane", hospital: "H2" },
      makeContextWithAccess()
    );

    expect(result).toEqual({ ...updated, role: "OWNER", isPrimary: true });
  });

  it("calls setPrimaryPatient when isPrimary=true", async () => {
    vi.mocked(patientRepository.update).mockResolvedValue({ id: "pat-1" } as never);
    vi.mocked(patientRepository.getUserPatientAccess).mockResolvedValue({
      role: "OWNER",
      isPrimary: true,
    } as never);

    await updatePatientCommand(
      { patientId: "pat-1", isPrimary: true },
      makeContext()
    );

    expect(patientRepository.setPrimaryPatient).toHaveBeenCalledWith("user-1", "pat-1");
  });

  it("converts admissionDate when provided", async () => {
    vi.mocked(patientRepository.update).mockResolvedValue({ id: "pat-1" } as never);
    vi.mocked(patientRepository.getUserPatientAccess).mockResolvedValue(null);

    await updatePatientCommand(
      { patientId: "pat-1", admissionDate: "2024-03-01T00:00:00.000Z" },
      makeContext()
    );

    expect(patientRepository.update).toHaveBeenCalledWith(
      "pat-1",
      expect.objectContaining({ admissionDate: new Date("2024-03-01T00:00:00.000Z") })
    );
  });
});

describe("deletePatientCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("deletes patient and reassigns primary", async () => {
    vi.mocked(patientRepository.delete).mockResolvedValue(undefined as never);
    vi.mocked(patientRepository.reassignPrimaryAfterDelete).mockResolvedValue(null);

    const result = await deletePatientCommand({ patientId: "pat-1" }, makeContext());

    expect(result).toEqual({ success: true });
    expect(patientRepository.delete).toHaveBeenCalledWith("pat-1");
    expect(patientRepository.reassignPrimaryAfterDelete).toHaveBeenCalledWith("user-1");
  });
});

describe("listPatientsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns patients and limits", async () => {
    const patients = [{ id: "pat-1", name: "John" }];
    vi.mocked(patientRepository.findUserPatients).mockResolvedValue(patients as never);
    vi.mocked(patientRepository.canCreatePatient).mockResolvedValue({
      canCreate: true,
      currentCount: 1,
      maxPatients: 5,
    });

    const result = await listPatientsCommand({}, makeContext());

    expect(result).toEqual({
      patients,
      canCreate: true,
      currentCount: 1,
      maxPatients: 5,
    });
  });
});

describe("getPrimaryPatientCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns patient when primary exists", async () => {
    vi.mocked(patientRepository.findPrimaryPatientId).mockResolvedValue("pat-1");
    const patient = { id: "pat-1", name: "John" };
    vi.mocked(patientRepository.findById).mockResolvedValue(patient as never);

    const result = await getPrimaryPatientCommand({}, makeContext());

    expect(result).toEqual({ patient });
  });

  it("returns null when no primary", async () => {
    vi.mocked(patientRepository.findPrimaryPatientId).mockResolvedValue(null);

    const result = await getPrimaryPatientCommand({}, makeContext());

    expect(result).toEqual({ patient: null });
  });
});

describe("updatePrimaryPatientCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("updates the primary patient", async () => {
    vi.mocked(patientRepository.findPrimaryPatientId).mockResolvedValue("pat-1");
    vi.mocked(validatePatientAccess).mockResolvedValue({ role: "OWNER" } as never);
    const updated = { id: "pat-1", name: "Updated" };
    vi.mocked(patientRepository.update).mockResolvedValue(updated as never);

    const result = await updatePrimaryPatientCommand({ name: "Updated" }, makeContext());

    expect(result).toEqual(updated);
  });

  it("throws ValidationError when no primary patient", async () => {
    vi.mocked(patientRepository.findPrimaryPatientId).mockResolvedValue(null);

    await expect(
      updatePrimaryPatientCommand({ name: "X" }, makeContext())
    ).rejects.toThrow("No patient found");
  });

  it("throws ForbiddenError when access denied", async () => {
    vi.mocked(patientRepository.findPrimaryPatientId).mockResolvedValue("pat-1");
    vi.mocked(validatePatientAccess).mockResolvedValue(null);

    await expect(
      updatePrimaryPatientCommand({ name: "X" }, makeContext())
    ).rejects.toThrow("permission");
  });

  it("converts admissionDate", async () => {
    vi.mocked(patientRepository.findPrimaryPatientId).mockResolvedValue("pat-1");
    vi.mocked(validatePatientAccess).mockResolvedValue({ role: "OWNER" } as never);
    vi.mocked(patientRepository.update).mockResolvedValue({ id: "pat-1" } as never);

    await updatePrimaryPatientCommand(
      { admissionDate: "2024-05-01T00:00:00.000Z" },
      makeContext()
    );

    expect(patientRepository.update).toHaveBeenCalledWith(
      "pat-1",
      expect.objectContaining({ admissionDate: new Date("2024-05-01T00:00:00.000Z") })
    );
  });
});

describe("createContactCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a contact with all fields", async () => {
    const contact = { id: "c-1", name: "Mom", phone: "+1234", relationship: "Mother" };
    vi.mocked(patientRepository.createContact).mockResolvedValue(contact as never);

    const result = await createContactCommand(
      { patientId: "pat-1", name: "Mom", phone: "+1234", relationship: "Mother" },
      makeContext()
    );

    expect(result).toEqual(contact);
    expect(patientRepository.createContact).toHaveBeenCalledWith({
      patientId: "pat-1",
      name: "Mom",
      phone: "+1234",
      relationship: "Mother",
    });
  });
});

describe("deleteContactCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("deletes existing contact", async () => {
    vi.mocked(patientRepository.findContactById).mockResolvedValue({ id: "c-1" } as never);
    vi.mocked(patientRepository.deleteContact).mockResolvedValue(undefined as never);

    const result = await deleteContactCommand({ id: "c-1" }, makeContext());

    expect(result).toEqual({ success: true });
    expect(patientRepository.deleteContact).toHaveBeenCalledWith("c-1");
  });

  it("throws NotFoundError for missing contact", async () => {
    vi.mocked(patientRepository.findContactById).mockResolvedValue(null);

    await expect(
      deleteContactCommand({ id: "missing" }, makeContext())
    ).rejects.toThrow("Contact not found");
  });
});
