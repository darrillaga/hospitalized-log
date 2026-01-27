import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

// We need to re-mock next/navigation per-test with different pathnames
// The global mock in vitest.setup.ts provides a default
vi.mock("@/components/providers/patient-provider", () => ({
  useCurrentPatient: vi.fn(),
}));

import { usePatientId } from "../use-patient-id";
import { useCurrentPatient } from "@/components/providers/patient-provider";

// We need to override usePathname for different tests
const mockUsePathname = vi.fn();
vi.mock("next/navigation", async () => {
  return {
    useRouter: () => ({
      push: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
      prefetch: vi.fn(),
    }),
    usePathname: () => mockUsePathname(),
    useSearchParams: () => new URLSearchParams(),
  };
});

describe("usePatientId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePathname.mockReturnValue("/es/dashboard");
    vi.mocked(useCurrentPatient).mockReturnValue({ patient: null } as never);
  });

  it("extracts patientId from patient-scoped URL", () => {
    mockUsePathname.mockReturnValue("/es/p/patient-123/timeline");

    const { result } = renderHook(() => usePatientId());

    expect(result.current.patientId).toBe("patient-123");
    expect(result.current.isPatientRoute).toBe(true);
    expect(result.current.locale).toBe("es");
  });

  it("returns empty patientId for non-patient routes", () => {
    mockUsePathname.mockReturnValue("/es/dashboard");

    const { result } = renderHook(() => usePatientId());

    expect(result.current.patientId).toBe("");
    expect(result.current.isPatientRoute).toBe(false);
  });

  it("extracts locale from pathname", () => {
    mockUsePathname.mockReturnValue("/en/p/patient-1/notes");

    const { result } = renderHook(() => usePatientId());

    expect(result.current.locale).toBe("en");
    expect(result.current.patientId).toBe("patient-1");
  });

  it("gets patient from context provider", () => {
    mockUsePathname.mockReturnValue("/es/p/patient-1/timeline");
    vi.mocked(useCurrentPatient).mockReturnValue({
      patient: { id: "patient-1", name: "Test Patient" },
    } as never);

    const { result } = renderHook(() => usePatientId());

    expect(result.current.patient).toEqual({ id: "patient-1", name: "Test Patient" });
  });

  it("handles provider not available (catch block)", () => {
    mockUsePathname.mockReturnValue("/es/p/patient-1/timeline");
    vi.mocked(useCurrentPatient).mockImplementation(() => {
      throw new Error("Provider not found");
    });

    const { result } = renderHook(() => usePatientId());

    expect(result.current.patient).toBeNull();
    expect(result.current.patientId).toBe("patient-1");
  });

  it("builds patient-scoped URLs with getPatientHref", () => {
    mockUsePathname.mockReturnValue("/es/p/patient-123/timeline");

    const { result } = renderHook(() => usePatientId());

    expect(result.current.getPatientHref("/notes")).toBe("/es/p/patient-123/notes");
    expect(result.current.getPatientHref("/medications")).toBe("/es/p/patient-123/medications");
  });

  it("builds non-patient URLs with getPatientHref when no patientId", () => {
    mockUsePathname.mockReturnValue("/es/dashboard");

    const { result } = renderHook(() => usePatientId());

    expect(result.current.getPatientHref("/settings")).toBe("/es/settings");
  });

  it("defaults locale to empty string for root pathname", () => {
    mockUsePathname.mockReturnValue("/");

    const { result } = renderHook(() => usePatientId());

    expect(result.current.locale).toBe("");
    expect(result.current.patientId).toBe("");
  });

  it("defaults locale to 'es' when split returns undefined for segment", () => {
    // Empty string pathname: "".split("/") = [""], so [1] is undefined, falls back to "es"
    mockUsePathname.mockReturnValue("");

    const { result } = renderHook(() => usePatientId());

    expect(result.current.locale).toBe("es");
    expect(result.current.patientId).toBe("");
  });
});
