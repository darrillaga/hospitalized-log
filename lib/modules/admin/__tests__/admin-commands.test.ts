import { describe, it, expect, vi, beforeEach } from "vitest";
import { listWhitelistCommand } from "../commands/list-whitelist.command";
import { createWhitelistCommand } from "../commands/create-whitelist.command";
import { deleteWhitelistCommand } from "../commands/delete-whitelist.command";
import { listFeatureFlagsCommand } from "../commands/list-feature-flags.command";
import { updateFeatureFlagsCommand } from "../commands/update-feature-flags.command";
import { CommandContext } from "@/lib/modules/core/types/context";

vi.mock("../repositories/admin.repository", () => ({
  adminRepository: {
    findAllWhitelistEntries: vi.fn(),
    findWhitelistByEmail: vi.fn(),
    findWhitelistById: vi.fn(),
    createWhitelistEntry: vi.fn(),
    deleteWhitelistEntry: vi.fn(),
    findAllUsersWithFlags: vi.fn(),
    findUserById: vi.fn(),
    upsertFeatureFlags: vi.fn(),
  },
}));

vi.mock("@/lib/admin", () => ({
  isAdmin: vi.fn(),
}));

import { adminRepository } from "../repositories/admin.repository";
import { isAdmin } from "@/lib/admin";

function makeContext(email = "admin@test.com"): CommandContext {
  return {
    user: { id: "user-1", email, name: "Admin", image: null, role: "USER" as const },
    patientAccess: null,
  };
}

function makeNonAdminContext(): CommandContext {
  return {
    user: null,
    patientAccess: null,
  };
}

describe("listWhitelistCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws UnauthorizedError for non-admin", async () => {
    vi.mocked(isAdmin).mockReturnValue(false);

    await expect(
      listWhitelistCommand({}, makeContext("user@test.com"))
    ).rejects.toThrow("Unauthorized");
  });

  it("throws UnauthorizedError when no user", async () => {
    await expect(
      listWhitelistCommand({}, makeNonAdminContext())
    ).rejects.toThrow("Unauthorized");
  });

  it("returns whitelist entries for admin", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    const entries = [{ id: "w-1", email: "test@test.com" }];
    vi.mocked(adminRepository.findAllWhitelistEntries).mockResolvedValue(entries as never);

    const result = await listWhitelistCommand({}, makeContext());

    expect(result).toEqual({ entries });
  });
});

describe("createWhitelistCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws UnauthorizedError for non-admin", async () => {
    vi.mocked(isAdmin).mockReturnValue(false);

    await expect(
      createWhitelistCommand({ email: "new@test.com" }, makeContext())
    ).rejects.toThrow("Unauthorized");
  });

  it("throws ValidationError for duplicate email", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findWhitelistByEmail).mockResolvedValue({
      id: "w-1",
    } as never);

    await expect(
      createWhitelistCommand({ email: "existing@test.com" }, makeContext())
    ).rejects.toThrow("ya está en la lista");
  });

  it("lowercases email before creating", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findWhitelistByEmail).mockResolvedValue(null);
    const entry = { id: "w-1", email: "new@test.com" };
    vi.mocked(adminRepository.createWhitelistEntry).mockResolvedValue(entry as never);

    await createWhitelistCommand({ email: "NEW@Test.com" }, makeContext());

    expect(adminRepository.findWhitelistByEmail).toHaveBeenCalledWith("new@test.com");
    expect(adminRepository.createWhitelistEntry).toHaveBeenCalledWith({
      email: "new@test.com",
      approvedBy: "admin@test.com",
    });
  });

  it("returns created entry", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findWhitelistByEmail).mockResolvedValue(null);
    const entry = { id: "w-1", email: "new@test.com" };
    vi.mocked(adminRepository.createWhitelistEntry).mockResolvedValue(entry as never);

    const result = await createWhitelistCommand({ email: "new@test.com" }, makeContext());

    expect(result).toEqual(entry);
  });
});

describe("deleteWhitelistCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws UnauthorizedError for non-admin", async () => {
    vi.mocked(isAdmin).mockReturnValue(false);

    await expect(
      deleteWhitelistCommand({ id: "w-1" }, makeContext())
    ).rejects.toThrow("Unauthorized");
  });

  it("throws NotFoundError when entry missing", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findWhitelistById).mockResolvedValue(null);

    await expect(
      deleteWhitelistCommand({ id: "missing" }, makeContext())
    ).rejects.toThrow("Entrada no encontrada");
  });

  it("throws ValidationError when self-deleting", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findWhitelistById).mockResolvedValue({
      id: "w-1",
      email: "admin@test.com",
    } as never);

    await expect(
      deleteWhitelistCommand({ id: "w-1" }, makeContext())
    ).rejects.toThrow("No puedes eliminarte a ti mismo");
  });

  it("deletes entry successfully", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findWhitelistById).mockResolvedValue({
      id: "w-1",
      email: "other@test.com",
    } as never);
    vi.mocked(adminRepository.deleteWhitelistEntry).mockResolvedValue(undefined as never);

    const result = await deleteWhitelistCommand({ id: "w-1" }, makeContext());

    expect(result).toEqual({ success: true });
    expect(adminRepository.deleteWhitelistEntry).toHaveBeenCalledWith("w-1");
  });
});

describe("listFeatureFlagsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws UnauthorizedError for non-admin", async () => {
    vi.mocked(isAdmin).mockReturnValue(false);

    await expect(
      listFeatureFlagsCommand({}, makeContext())
    ).rejects.toThrow("Unauthorized");
  });

  it("returns users with flags for admin", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    const users = [{ id: "u-1", email: "test@test.com", featureFlags: null }];
    vi.mocked(adminRepository.findAllUsersWithFlags).mockResolvedValue(users as never);

    const result = await listFeatureFlagsCommand({}, makeContext());

    expect(result).toEqual({ users });
  });
});

describe("updateFeatureFlagsCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("throws UnauthorizedError for non-admin", async () => {
    vi.mocked(isAdmin).mockReturnValue(false);

    await expect(
      updateFeatureFlagsCommand(
        { userId: "u-1", isPremium: true },
        makeContext()
      )
    ).rejects.toThrow("Unauthorized");
  });

  it("throws NotFoundError when user not found", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findUserById).mockResolvedValue(null);

    await expect(
      updateFeatureFlagsCommand(
        { userId: "missing", isPremium: true },
        makeContext()
      )
    ).rejects.toThrow("User not found");
  });

  it("upserts feature flags", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findUserById).mockResolvedValue({ id: "u-1" } as never);
    const flags = { id: "ff-1", isPremium: true };
    vi.mocked(adminRepository.upsertFeatureFlags).mockResolvedValue(flags as never);

    const result = await updateFeatureFlagsCommand(
      { userId: "u-1", isPremium: true, aiChat: true },
      makeContext()
    );

    expect(result).toEqual(flags);
    expect(adminRepository.upsertFeatureFlags).toHaveBeenCalledWith("u-1", {
      isPremium: true,
      aiChat: true,
    });
  });

  it("converts premiumUntil date string", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findUserById).mockResolvedValue({ id: "u-1" } as never);
    vi.mocked(adminRepository.upsertFeatureFlags).mockResolvedValue({} as never);

    await updateFeatureFlagsCommand(
      { userId: "u-1", premiumUntil: "2025-01-01T00:00:00.000Z" },
      makeContext()
    );

    expect(adminRepository.upsertFeatureFlags).toHaveBeenCalledWith("u-1", {
      premiumUntil: new Date("2025-01-01T00:00:00.000Z"),
    });
  });

  it("handles null premiumUntil", async () => {
    vi.mocked(isAdmin).mockReturnValue(true);
    vi.mocked(adminRepository.findUserById).mockResolvedValue({ id: "u-1" } as never);
    vi.mocked(adminRepository.upsertFeatureFlags).mockResolvedValue({} as never);

    await updateFeatureFlagsCommand(
      { userId: "u-1", premiumUntil: null },
      makeContext()
    );

    expect(adminRepository.upsertFeatureFlags).toHaveBeenCalledWith("u-1", {
      premiumUntil: null,
    });
  });
});
