import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { isVoiceInputSupported, createSpeechRecognition } from "../voice-input";

describe("voice-input", () => {
  let originalWindow: typeof globalThis.window;

  beforeEach(() => {
    originalWindow = globalThis.window;
  });

  afterEach(() => {
    // Restore window
    if (originalWindow) {
      globalThis.window = originalWindow;
    }
    vi.restoreAllMocks();
  });

  describe("isVoiceInputSupported", () => {
    it("returns false when window is undefined", () => {
      const win = globalThis.window;
      // @ts-expect-error - testing undefined window
      delete globalThis.window;
      expect(isVoiceInputSupported()).toBe(false);
      globalThis.window = win;
    });

    it("returns false when SpeechRecognition is not available", () => {
      expect(isVoiceInputSupported()).toBe(false);
    });

    it("returns true when webkitSpeechRecognition is available", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {};
      expect(isVoiceInputSupported()).toBe(true);
      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("returns true when SpeechRecognition is available", () => {
      // @ts-expect-error - mock browser API
      window.SpeechRecognition = class {};
      expect(isVoiceInputSupported()).toBe(true);
      // @ts-expect-error - clean up
      delete window.SpeechRecognition;
    });
  });

  describe("createSpeechRecognition", () => {
    it("returns null when not supported", () => {
      const result = createSpeechRecognition();
      expect(result).toBeNull();
    });

    it("creates configured instance with defaults", () => {
      const mockInstance = {
        lang: "",
        continuous: false,
        interimResults: false,
        onresult: null,
        onerror: null,
        onstart: null,
        onend: null,
        start: vi.fn(),
        stop: vi.fn(),
      };
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult = null;
        onerror = null;
        onstart = null;
        onend = null;
        start = mockInstance.start;
        stop = mockInstance.stop;
      };

      const result = createSpeechRecognition();
      expect(result).not.toBeNull();
      expect(result!.lang).toBe("es-ES");
      expect(result!.continuous).toBe(false);
      expect(result!.interimResults).toBe(true);

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("creates configured instance with custom options", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult = null;
        onerror = null;
        onstart = null;
        onend = null;
        start = vi.fn();
        stop = vi.fn();
      };

      const result = createSpeechRecognition({
        language: "en-US",
        continuous: true,
        interimResults: false,
      });
      expect(result).not.toBeNull();
      expect(result!.lang).toBe("en-US");
      expect(result!.continuous).toBe(true);
      expect(result!.interimResults).toBe(false);

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("calls onResult callback when receiving results", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult: ((event: unknown) => void) | null = null;
        onerror = null;
        onstart = null;
        onend = null;
        start = vi.fn();
        stop = vi.fn();
      };

      const onResult = vi.fn();
      const recognition = createSpeechRecognition({ onResult });

      // Simulate a result event
      recognition!.onresult!({
        resultIndex: 0,
        results: {
          length: 1,
          0: {
            isFinal: true,
            0: { transcript: "hola mundo" },
          },
        },
      });

      expect(onResult).toHaveBeenCalledWith("hola mundo", true);

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("calls onResult with interim results", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult: ((event: unknown) => void) | null = null;
        onerror = null;
        onstart = null;
        onend = null;
        start = vi.fn();
        stop = vi.fn();
      };

      const onResult = vi.fn();
      const recognition = createSpeechRecognition({ onResult });

      recognition!.onresult!({
        resultIndex: 0,
        results: {
          length: 1,
          0: {
            isFinal: false,
            0: { transcript: "hola" },
          },
        },
      });

      expect(onResult).toHaveBeenCalledWith("hola", false);

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("calls onError with mapped error messages", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult = null;
        onerror: ((event: unknown) => void) | null = null;
        onstart = null;
        onend = null;
        start = vi.fn();
        stop = vi.fn();
      };

      const onError = vi.fn();
      const recognition = createSpeechRecognition({ onError });

      // Test no-speech error
      recognition!.onerror!({ error: "no-speech" });
      expect(onError).toHaveBeenCalledWith("No se detectó voz. Intenta de nuevo.");

      onError.mockClear();
      recognition!.onerror!({ error: "audio-capture" });
      expect(onError).toHaveBeenCalledWith("No se pudo acceder al micrófono.");

      onError.mockClear();
      recognition!.onerror!({ error: "not-allowed" });
      expect(onError).toHaveBeenCalledWith("Permiso de micrófono denegado.");

      onError.mockClear();
      recognition!.onerror!({ error: "network" });
      expect(onError).toHaveBeenCalledWith("Error de red. Verifica tu conexión.");

      onError.mockClear();
      recognition!.onerror!({ error: "unknown-error" });
      expect(onError).toHaveBeenCalledWith("Error: unknown-error");

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("calls onStart callback", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult = null;
        onerror = null;
        onstart: (() => void) | null = null;
        onend = null;
        start = vi.fn();
        stop = vi.fn();
      };

      const onStart = vi.fn();
      const recognition = createSpeechRecognition({ onStart });

      recognition!.onstart!();
      expect(onStart).toHaveBeenCalled();

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("calls onEnd callback", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult = null;
        onerror = null;
        onstart = null;
        onend: (() => void) | null = null;
        start = vi.fn();
        stop = vi.fn();
      };

      const onEnd = vi.fn();
      const recognition = createSpeechRecognition({ onEnd });

      recognition!.onend!();
      expect(onEnd).toHaveBeenCalled();

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("skips null result entries in results list", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult: ((event: unknown) => void) | null = null;
        onerror = null;
        onstart = null;
        onend = null;
        start = vi.fn();
        stop = vi.fn();
      };

      const onResult = vi.fn();
      const recognition = createSpeechRecognition({ onResult });

      // Simulate results where one entry is null/undefined (falsy)
      recognition!.onresult!({
        resultIndex: 0,
        results: {
          length: 2,
          0: null, // falsy result - should be skipped by `if (result)` check
          1: {
            isFinal: true,
            0: { transcript: "hello" },
          },
        },
      });

      expect(onResult).toHaveBeenCalledWith("hello", true);

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("handles result with missing transcript gracefully", () => {
      // @ts-expect-error - mock browser API
      window.webkitSpeechRecognition = class {
        lang = "";
        continuous = false;
        interimResults = false;
        onresult: ((event: unknown) => void) | null = null;
        onerror = null;
        onstart = null;
        onend = null;
        start = vi.fn();
        stop = vi.fn();
      };

      const onResult = vi.fn();
      const recognition = createSpeechRecognition({ onResult });

      recognition!.onresult!({
        resultIndex: 0,
        results: {
          length: 1,
          0: {
            isFinal: false,
            0: { transcript: undefined },
          },
        },
      });

      expect(onResult).toHaveBeenCalledWith("", false);

      // @ts-expect-error - clean up
      delete window.webkitSpeechRecognition;
    });

    it("returns null when SpeechRecognitionClass is undefined after support check", () => {
      // This tests the second null check inside createSpeechRecognition
      // where webkitSpeechRecognition might pass the 'in' check but be undefined
      const origWebkit = (window as Record<string, unknown>).webkitSpeechRecognition;
      const origSpeech = (window as Record<string, unknown>).SpeechRecognition;

      // Set to truthy for the 'in' check but null/undefined for the ?? operator
      Object.defineProperty(window, "webkitSpeechRecognition", {
        value: undefined,
        configurable: true,
        writable: true,
      });
      Object.defineProperty(window, "SpeechRecognition", {
        value: undefined,
        configurable: true,
        writable: true,
      });

      // isVoiceInputSupported checks 'in' operator, so this will pass
      // but the ?? will yield undefined
      const result = createSpeechRecognition();
      expect(result).toBeNull();

      // Restore
      if (origWebkit !== undefined) {
        (window as Record<string, unknown>).webkitSpeechRecognition = origWebkit;
      } else {
        delete (window as Record<string, unknown>).webkitSpeechRecognition;
      }
      if (origSpeech !== undefined) {
        (window as Record<string, unknown>).SpeechRecognition = origSpeech;
      } else {
        delete (window as Record<string, unknown>).SpeechRecognition;
      }
    });
  });
});
