import { describe, it, expect, vi, beforeEach } from "vitest";
import { addMemberCommand } from "../commands/add-member.command";
import { listMembersCommand } from "../commands/list-members.command";
import { removeMemberCommand } from "../commands/remove-member.command";
import { updateMemberRoleCommand } from "../commands/update-member-role.command";
import { searchUsersCommand } from "../commands/search-users.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("@/lib/i18n", () => ({
  getServerTranslations: () => (key: string, params?: Record<string, string | number>) => {
    const messages: Record<string, string> = {
      errorMemberNotFound: "Miembro no encontrado.",
      errorLastAdminRemove: "No se puede eliminar al último administrador.",
      errorLastAdminRoleChange: "No se puede cambiar el rol del último administrador.",
      errorMemberLimitReached: `Límite de miembros alcanzado. Máximo ${params?.max ?? ""} miembros permitidos.`,
      errorAlreadyMember: "Este usuario ya es miembro del paciente.",
    };
    return messages[key] ?? key;
  },
}));

vi.mock("../repositories/member.repository", () => ({
  memberRepository: {
    findByPatientId: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    updateRole: vi.fn(),
    delete: vi.fn(),
    countOwners: vi.fn(),
    existsByEmail: vi.fn(),
    searchUsers: vi.fn(),
  },
}));

vi.mock("@/lib/feature-flags", () => ({
  canAddMember: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    whitelistEntry: { upsert: vi.fn() },
  },
}));

import { memberRepository } from "../repositories/member.repository";
import { canAddMember } from "@/lib/feature-flags";
import { prisma } from "@/lib/db";

function makeContext(): CommandContext {
  return {
    user: { id: "user-1", email: "t@t.com", name: "T", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

describe("addMemberCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws ForbiddenError when member limit reached", async () => {
    vi.mocked(canAddMember).mockResolvedValue({
      canAdd: false,
      currentCount: 10,
      maxAllowed: 10,
    });

    await expect(
      addMemberCommand(
        { patientId: "pat-1", email: "new@test.com", role: "CAREGIVER" },
        makeContext()
      )
    ).rejects.toThrow("Límite de miembros alcanzado");
  });

  it("throws ConflictError when already a member", async () => {
    vi.mocked(canAddMember).mockResolvedValue({
      canAdd: true,
      currentCount: 1,
      maxAllowed: 10,
    });
    vi.mocked(memberRepository.existsByEmail).mockResolvedValue(true);

    await expect(
      addMemberCommand(
        { patientId: "pat-1", email: "existing@test.com", role: "CAREGIVER" },
        makeContext()
      )
    ).rejects.toThrow("ya es miembro");
  });

  it("creates active member when user exists", async () => {
    vi.mocked(canAddMember).mockResolvedValue({
      canAdd: true,
      currentCount: 1,
      maxAllowed: 10,
    });
    vi.mocked(memberRepository.existsByEmail).mockResolvedValue(false);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "existing-user",
      email: "new@test.com",
      name: "New User",
    } as never);
    vi.mocked(memberRepository.create).mockResolvedValue({
      id: "up-1",
      user: { id: "existing-user", name: "New User", email: "new@test.com", image: null },
      role: "CAREGIVER",
      createdAt: new Date("2024-01-01"),
    } as never);

    const result = await addMemberCommand(
      { patientId: "pat-1", email: "new@test.com", role: "CAREGIVER" },
      makeContext()
    );

    expect(result.status).toBe("active");
    expect(result.userId).toBe("existing-user");
    expect(memberRepository.create).toHaveBeenCalledWith({
      userId: "existing-user",
      patientId: "pat-1",
      role: "CAREGIVER",
    });
  });

  it("creates invited member when user does not exist", async () => {
    vi.mocked(canAddMember).mockResolvedValue({
      canAdd: true,
      currentCount: 1,
      maxAllowed: 10,
    });
    vi.mocked(memberRepository.existsByEmail).mockResolvedValue(false);
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.whitelistEntry.upsert).mockResolvedValue({} as never);

    const result = await addMemberCommand(
      { patientId: "pat-1", email: "new@test.com", role: "VIEWER" },
      makeContext()
    );

    expect(result.status).toBe("invited");
    expect(result.email).toBe("new@test.com");
    expect(prisma.whitelistEntry.upsert).toHaveBeenCalled();
  });
});

describe("listMembersCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns mapped members", async () => {
    vi.mocked(memberRepository.findByPatientId).mockResolvedValue([
      {
        id: "up-1",
        user: { id: "u-1", name: "John", email: "j@t.com", image: null },
        role: "OWNER",
        createdAt: new Date("2024-01-01"),
      },
    ] as never);

    const result = await listMembersCommand({ patientId: "pat-1" }, makeContext());

    expect(result.members).toEqual([
      {
        id: "up-1",
        userId: "u-1",
        name: "John",
        email: "j@t.com",
        image: null,
        role: "OWNER",
        createdAt: new Date("2024-01-01"),
      },
    ]);
  });
});

describe("removeMemberCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws NotFoundError when member not found", async () => {
    vi.mocked(memberRepository.findById).mockResolvedValue(null);

    await expect(
      removeMemberCommand({ patientId: "pat-1", memberId: "m-1" }, makeContext())
    ).rejects.toThrow("Miembro no encontrado");
  });

  it("throws ForbiddenError when removing last OWNER", async () => {
    vi.mocked(memberRepository.findById).mockResolvedValue({
      id: "up-1",
      role: "OWNER",
    } as never);
    vi.mocked(memberRepository.countOwners).mockResolvedValue(1);

    await expect(
      removeMemberCommand({ patientId: "pat-1", memberId: "up-1" }, makeContext())
    ).rejects.toThrow("último administrador");
  });

  it("deletes member successfully", async () => {
    vi.mocked(memberRepository.findById).mockResolvedValue({
      id: "up-1",
      role: "CAREGIVER",
    } as never);
    vi.mocked(memberRepository.delete).mockResolvedValue(undefined as never);

    const result = await removeMemberCommand(
      { patientId: "pat-1", memberId: "up-1" },
      makeContext()
    );

    expect(result).toEqual({ success: true });
  });

  it("allows removing OWNER when multiple owners exist", async () => {
    vi.mocked(memberRepository.findById).mockResolvedValue({
      id: "up-1",
      role: "OWNER",
    } as never);
    vi.mocked(memberRepository.countOwners).mockResolvedValue(2);
    vi.mocked(memberRepository.delete).mockResolvedValue(undefined as never);

    const result = await removeMemberCommand(
      { patientId: "pat-1", memberId: "up-1" },
      makeContext()
    );

    expect(result).toEqual({ success: true });
  });
});

describe("updateMemberRoleCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws NotFoundError when member not found", async () => {
    vi.mocked(memberRepository.findById).mockResolvedValue(null);

    await expect(
      updateMemberRoleCommand(
        { patientId: "pat-1", memberId: "m-1", role: "VIEWER" },
        makeContext()
      )
    ).rejects.toThrow("Miembro no encontrado");
  });

  it("throws ForbiddenError when demoting last OWNER", async () => {
    vi.mocked(memberRepository.findById).mockResolvedValue({
      id: "up-1",
      role: "OWNER",
    } as never);
    vi.mocked(memberRepository.countOwners).mockResolvedValue(1);

    await expect(
      updateMemberRoleCommand(
        { patientId: "pat-1", memberId: "up-1", role: "VIEWER" },
        makeContext()
      )
    ).rejects.toThrow("último administrador");
  });

  it("allows demoting OWNER when multiple owners exist", async () => {
    vi.mocked(memberRepository.findById).mockResolvedValue({
      id: "up-1",
      role: "OWNER",
    } as never);
    vi.mocked(memberRepository.countOwners).mockResolvedValue(2);
    vi.mocked(memberRepository.updateRole).mockResolvedValue({
      id: "up-1",
      user: { id: "u-1", name: "John", email: "j@t.com", image: null },
      role: "VIEWER",
      createdAt: new Date("2024-01-01"),
    } as never);

    const result = await updateMemberRoleCommand(
      { patientId: "pat-1", memberId: "up-1", role: "VIEWER" },
      makeContext()
    );

    expect(result.role).toBe("VIEWER");
    expect(memberRepository.updateRole).toHaveBeenCalled();
  });

  it("updates role successfully", async () => {
    vi.mocked(memberRepository.findById).mockResolvedValue({
      id: "up-1",
      role: "CAREGIVER",
    } as never);
    vi.mocked(memberRepository.updateRole).mockResolvedValue({
      id: "up-1",
      user: { id: "u-1", name: "John", email: "j@t.com", image: null },
      role: "VIEWER",
      createdAt: new Date("2024-01-01"),
    } as never);

    const result = await updateMemberRoleCommand(
      { patientId: "pat-1", memberId: "up-1", role: "VIEWER" },
      makeContext()
    );

    expect(result.role).toBe("VIEWER");
  });
});

describe("searchUsersCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes query and patientId", async () => {
    vi.mocked(memberRepository.searchUsers).mockResolvedValue([]);

    await searchUsersCommand({ q: "john", patientId: "pat-1" }, makeContext());

    expect(memberRepository.searchUsers).toHaveBeenCalledWith("john", "pat-1");
  });

  it("returns users wrapper", async () => {
    const users = [{ id: "u-1", name: "John", email: "j@t.com", image: null }];
    vi.mocked(memberRepository.searchUsers).mockResolvedValue(users as never);

    const result = await searchUsersCommand({ q: "john", patientId: "pat-1" }, makeContext());

    expect(result).toEqual({ users });
  });
});
