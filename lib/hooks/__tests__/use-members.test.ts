import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useMembers } from "../use-members";
import { toast } from "sonner";

// Mock global fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe("useMembers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it("fetches members on mount", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          members: [
            {
              id: "m1",
              userId: "u1",
              name: "Alice",
              email: "a@a.com",
              image: null,
              role: "OWNER",
              createdAt: "2024-01-01",
            },
          ],
        }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.members).toHaveLength(1);
    expect(result.current.members[0].name).toBe("Alice");
    expect(result.current.isOwner).toBe(true);
    expect(result.current.memberCount).toBe(1);
    expect(result.current.canAdd).toBe(true);
  });

  it("handles fetch error gracefully", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch.mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.members).toEqual([]);
    consoleSpy.mockRestore();
  });

  it("handles non-ok response", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: "Not found" }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.members).toEqual([]);
  });

  it("does not fetch when patientId is empty", async () => {
    const { result } = renderHook(() => useMembers(""));

    // Give time for effects
    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
    });

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("adds member successfully with invited status", async () => {
    // Initial fetch
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Add member - returns invited status
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ status: "invited", email: "new@test.com" }),
    });
    // Refresh fetch after add
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          members: [
            {
              id: "m1",
              userId: "u1",
              name: null,
              email: "new@test.com",
              image: null,
              role: "VIEWER",
              createdAt: "2024-01-01",
              status: "invited",
            },
          ],
        }),
    });

    await act(async () => {
      const newMember = await result.current.addMember("new@test.com", "VIEWER");
      expect(newMember).toEqual({ status: "invited", email: "new@test.com" });
    });

    expect(toast.success).toHaveBeenCalledWith("Invitación enviada a new@test.com");
  });

  it("adds member successfully with active status", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ status: "active", id: "m1" }),
    });
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    await act(async () => {
      await result.current.addMember("existing@test.com", "CAREGIVER");
    });

    expect(toast.success).toHaveBeenCalledWith("Miembro agregado exitosamente");
  });

  it("handles add member API error", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: "Member already exists" }),
    });

    await act(async () => {
      const newMember = await result.current.addMember("existing@test.com", "VIEWER");
      expect(newMember).toBeNull();
    });

    expect(toast.error).toHaveBeenCalledWith("Member already exists");
  });

  it("handles add member API error with default message", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({}),
    });

    await act(async () => {
      await result.current.addMember("test@test.com", "VIEWER");
    });

    expect(toast.error).toHaveBeenCalledWith("Error al agregar miembro");
  });

  it("handles add member network error", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockRejectedValueOnce(new Error("Network error"));

    await act(async () => {
      const newMember = await result.current.addMember("test@test.com", "VIEWER");
      expect(newMember).toBeNull();
    });

    expect(toast.error).toHaveBeenCalledWith("Error al agregar miembro");
  });

  it("updates role successfully", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          members: [
            {
              id: "m1",
              userId: "u1",
              name: "Alice",
              email: "a@a.com",
              image: null,
              role: "VIEWER",
              createdAt: "2024-01-01",
            },
          ],
        }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true }),
    });
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    await act(async () => {
      const success = await result.current.updateRole("m1", "CAREGIVER");
      expect(success).toBe(true);
    });

    expect(toast.success).toHaveBeenCalledWith("Rol actualizado exitosamente");
  });

  it("handles update role API error", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: "Cannot change role" }),
    });

    await act(async () => {
      const success = await result.current.updateRole("m1", "OWNER");
      expect(success).toBe(false);
    });

    expect(toast.error).toHaveBeenCalledWith("Cannot change role");
  });

  it("handles update role with default error message", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({}),
    });

    await act(async () => {
      await result.current.updateRole("m1", "OWNER");
    });

    expect(toast.error).toHaveBeenCalledWith("Error al actualizar rol");
  });

  it("handles update role network error", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockRejectedValueOnce(new Error("Network"));

    await act(async () => {
      const success = await result.current.updateRole("m1", "OWNER");
      expect(success).toBe(false);
    });

    expect(toast.error).toHaveBeenCalledWith("Error al actualizar rol");
  });

  it("removes member successfully", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          members: [
            {
              id: "m1",
              userId: "u1",
              name: "Alice",
              email: "a@a.com",
              image: null,
              role: "VIEWER",
              createdAt: "2024-01-01",
            },
          ],
        }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true }),
    });
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    await act(async () => {
      const success = await result.current.removeMember("m1");
      expect(success).toBe(true);
    });

    expect(toast.success).toHaveBeenCalledWith("Miembro eliminado exitosamente");
  });

  it("handles remove member API error", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: "Cannot remove owner" }),
    });

    await act(async () => {
      const success = await result.current.removeMember("m1");
      expect(success).toBe(false);
    });

    expect(toast.error).toHaveBeenCalledWith("Cannot remove owner");
  });

  it("handles remove member with default error message", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({}),
    });

    await act(async () => {
      await result.current.removeMember("m1");
    });

    expect(toast.error).toHaveBeenCalledWith("Error al eliminar miembro");
  });

  it("handles remove member network error", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: [] }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockFetch.mockRejectedValueOnce(new Error("Network"));

    await act(async () => {
      const success = await result.current.removeMember("m1");
      expect(success).toBe(false);
    });

    expect(toast.error).toHaveBeenCalledWith("Error al eliminar miembro");
  });

  it("sets canAdd to false when at 10 members", async () => {
    const tenMembers = Array.from({ length: 10 }, (_, i) => ({
      id: `m${i}`,
      userId: `u${i}`,
      name: `Member ${i}`,
      email: `m${i}@test.com`,
      image: null,
      role: i === 0 ? "OWNER" : "VIEWER",
      createdAt: "2024-01-01",
    }));

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ members: tenMembers }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.canAdd).toBe(false);
    expect(result.current.memberCount).toBe(10);
    expect(result.current.maxMembers).toBe(10);
  });

  it("handles null members in response", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({}),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.members).toEqual([]);
    expect(result.current.memberCount).toBe(0);
  });

  it("isOwner returns false when no OWNER in members", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          members: [
            {
              id: "m1",
              userId: "u1",
              name: "Alice",
              email: "a@a.com",
              image: null,
              role: "VIEWER",
              createdAt: "2024-01-01",
            },
          ],
        }),
    });

    const { result } = renderHook(() => useMembers("patient-1"));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isOwner).toBe(false);
  });
});
