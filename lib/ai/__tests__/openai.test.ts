import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockCreate = vi.fn();

vi.mock("openai", () => {
  return {
    default: class MockOpenAI {
      chat = { completions: { create: mockCreate } };
    },
  };
});

describe("openai", () => {
  let savedApiKey: string | undefined;

  beforeEach(() => {
    savedApiKey = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    vi.resetModules();
    mockCreate.mockReset();
  });

  afterEach(() => {
    if (savedApiKey !== undefined) {
      process.env.OPENAI_API_KEY = savedApiKey;
    } else {
      delete process.env.OPENAI_API_KEY;
    }
  });

  async function freshImport() {
    return await import("../openai");
  }

  describe("getOpenAIClient", () => {
    it("returns null when no API key", async () => {
      const { getOpenAIClient } = await freshImport();
      expect(getOpenAIClient()).toBeNull();
    });

    it("returns OpenAI instance when API key exists", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const { getOpenAIClient } = await freshImport();
      const client = getOpenAIClient();
      expect(client).not.toBeNull();
      expect(client).toHaveProperty("chat");
    });

    it("returns same instance (singleton)", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const { getOpenAIClient } = await freshImport();
      const first = getOpenAIClient();
      const second = getOpenAIClient();
      expect(first).toBe(second);
    });
  });

  describe("generateChatCompletion", () => {
    it("returns null when no client (no API key)", async () => {
      const { generateChatCompletion } = await freshImport();
      const result = await generateChatCompletion([{ role: "user", content: "hello" }]);
      expect(result).toBeNull();
    });

    it("returns content from API response", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: "Hello back!" } }],
      });

      const { generateChatCompletion } = await freshImport();
      const result = await generateChatCompletion([{ role: "user", content: "hello" }]);
      expect(result).toBe("Hello back!");
      expect(mockCreate).toHaveBeenCalledWith({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "hello" }],
        temperature: 0.7,
        max_tokens: 1000,
      });
    });

    it("returns null when API throws error", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockCreate.mockRejectedValueOnce(new Error("API error"));

      const { generateChatCompletion } = await freshImport();
      const result = await generateChatCompletion([{ role: "user", content: "hello" }]);
      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalledWith("OpenAI API error:", expect.any(Error));
      consoleSpy.mockRestore();
    });

    it("returns null when no content in response", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: null } }],
      });

      const { generateChatCompletion } = await freshImport();
      const result = await generateChatCompletion([{ role: "user", content: "hello" }]);
      expect(result).toBeNull();
    });

    it("returns null when choices array is empty", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({ choices: [] });

      const { generateChatCompletion } = await freshImport();
      const result = await generateChatCompletion([{ role: "user", content: "hello" }]);
      expect(result).toBeNull();
    });

    it("uses custom options (model, temperature, maxTokens)", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: "Custom response" } }],
      });

      const { generateChatCompletion } = await freshImport();
      const result = await generateChatCompletion([{ role: "user", content: "hello" }], {
        model: "gpt-4",
        temperature: 0.5,
        maxTokens: 500,
      });
      expect(result).toBe("Custom response");
      expect(mockCreate).toHaveBeenCalledWith({
        model: "gpt-4",
        messages: [{ role: "user", content: "hello" }],
        temperature: 0.5,
        max_tokens: 500,
      });
    });
  });

  describe("analyzeMedicationImage", () => {
    const mockAnalysisResult = {
      identified: {
        name: "Ibuprofeno",
        dosageForm: "tableta",
        strength: "400mg",
        manufacturer: "Bayer",
      },
      suggestions: {
        name: "Ibuprofeno",
        dosage: "400mg",
        frequency: "Cada 8 horas",
      },
      interactions: [],
      warnings: ["No tomar con el estomago vacio"],
      confidence: "high",
      rawDescription: "Ibuprofeno 400mg tableta",
    };

    it("returns null when no client", async () => {
      const { analyzeMedicationImage } = await freshImport();
      const result = await analyzeMedicationImage("http://img.url/med.png", []);
      expect(result).toBeNull();
    });

    it("returns parsed result on success", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(mockAnalysisResult) } }],
      });

      const { analyzeMedicationImage } = await freshImport();
      const result = await analyzeMedicationImage("http://img.url/med.png", []);
      expect(result).toEqual(mockAnalysisResult);
    });

    it("returns null when no content returned", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: null } }],
      });

      const { analyzeMedicationImage } = await freshImport();
      const result = await analyzeMedicationImage("http://img.url/med.png", []);
      expect(result).toBeNull();
    });

    it("returns null on parse error", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: "not valid json" } }],
      });

      const { analyzeMedicationImage } = await freshImport();
      const result = await analyzeMedicationImage("http://img.url/med.png", []);
      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalledWith(
        "Medication image analysis error:",
        expect.any(SyntaxError)
      );
      consoleSpy.mockRestore();
    });

    it("handles existing medications list", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(mockAnalysisResult) } }],
      });

      const { analyzeMedicationImage } = await freshImport();
      const existingMeds = [
        { name: "Metformina", dosage: "500mg" },
        { name: "Losartan", dosage: "50mg" },
      ];
      const result = await analyzeMedicationImage("http://img.url/med.png", existingMeds);
      expect(result).toEqual(mockAnalysisResult);

      const callArgs = mockCreate.mock.calls[0][0];
      const systemContent = callArgs.messages[0].content;
      expect(systemContent).toContain("- Metformina (500mg)");
      expect(systemContent).toContain("- Losartan (50mg)");
    });

    it("handles empty existing medications list", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(mockAnalysisResult) } }],
      });

      const { analyzeMedicationImage } = await freshImport();
      await analyzeMedicationImage("http://img.url/med.png", []);

      const callArgs = mockCreate.mock.calls[0][0];
      const systemContent = callArgs.messages[0].content;
      expect(systemContent).toContain("No hay medicamentos registrados actualmente.");
    });

    it("returns null when choices array is empty", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({ choices: [] });

      const { analyzeMedicationImage } = await freshImport();
      const result = await analyzeMedicationImage("http://img.url/med.png", []);
      expect(result).toBeNull();
    });
  });

  describe("extractQuestionsFromNotes", () => {
    it("returns empty for empty notes array", async () => {
      const { extractQuestionsFromNotes } = await freshImport();
      const result = await extractQuestionsFromNotes([]);
      expect(result).toEqual([]);
    });

    it("returns parsed questions (lines ending with ?)", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: "Cual es el diagnostico?\nCuando le dan de alta?\nQue medicamentos toma?",
            },
          },
        ],
      });

      const { extractQuestionsFromNotes } = await freshImport();
      const result = await extractQuestionsFromNotes([
        { content: "Patient had fever", createdAt: new Date("2025-01-01") },
      ]);
      expect(result).toEqual([
        "Cual es el diagnostico?",
        "Cuando le dan de alta?",
        "Que medicamentos toma?",
      ]);
    });

    it("filters out lines not ending with ?", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: "Cual es el diagnostico?\nEsto no es pregunta\nCuando le dan de alta?",
            },
          },
        ],
      });

      const { extractQuestionsFromNotes } = await freshImport();
      const result = await extractQuestionsFromNotes([
        { content: "Patient note", createdAt: new Date("2025-01-01") },
      ]);
      expect(result).toEqual(["Cual es el diagnostico?", "Cuando le dan de alta?"]);
    });

    it("returns empty when generateChatCompletion returns null", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: null } }],
      });

      const { extractQuestionsFromNotes } = await freshImport();
      const result = await extractQuestionsFromNotes([
        { content: "Some note", createdAt: new Date("2025-01-01") },
      ]);
      expect(result).toEqual([]);
    });

    it("filters out empty lines", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: "Pregunta uno?\n\n\nPregunta dos?",
            },
          },
        ],
      });

      const { extractQuestionsFromNotes } = await freshImport();
      const result = await extractQuestionsFromNotes([
        { content: "Note content", createdAt: new Date("2025-01-01") },
      ]);
      expect(result).toEqual(["Pregunta uno?", "Pregunta dos?"]);
    });
  });

  describe("generateDailyRecap", () => {
    it("returns null for empty events", async () => {
      const { generateDailyRecap } = await freshImport();
      const result = await generateDailyRecap([]);
      expect(result).toBeNull();
    });

    it("returns recap text from generateChatCompletion", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: "Resumen: El paciente tuvo un dia estable." } }],
      });

      const { generateDailyRecap } = await freshImport();
      const result = await generateDailyRecap([
        {
          type: "vital",
          title: "Temperatura",
          description: "37.2 grados",
          timestamp: new Date("2025-01-15T10:30:00"),
        },
        {
          type: "medication",
          title: "Ibuprofeno",
          description: "Administrado 400mg",
          timestamp: new Date("2025-01-15T14:00:00"),
        },
      ]);
      expect(result).toBe("Resumen: El paciente tuvo un dia estable.");
      expect(mockCreate).toHaveBeenCalledTimes(1);
    });

    it("returns null when generateChatCompletion returns null", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: null } }],
      });

      const { generateDailyRecap } = await freshImport();
      const result = await generateDailyRecap([
        {
          type: "visit",
          title: "Visita",
          description: "Familia visito",
          timestamp: new Date("2025-01-15T16:00:00"),
        },
      ]);
      expect(result).toBeNull();
    });
  });

  describe("answerPatientQuestion", () => {
    it("returns insufficient response for empty context", async () => {
      const { answerPatientQuestion } = await freshImport();
      const result = await answerPatientQuestion("How is the patient?", []);
      expect(result).toEqual({
        answer:
          "No tengo suficiente información registrada para responder esta pregunta. Te sugiero agregar más notas o información sobre el paciente.",
        citations: [],
        confidence: "insufficient",
      });
    });

    it("returns null when no client", async () => {
      const { answerPatientQuestion } = await freshImport();
      const result = await answerPatientQuestion("How is the patient?", [
        { type: "note", content: "Patient is stable", timestamp: new Date("2025-01-15") },
      ]);
      expect(result).toBeNull();
    });

    it("returns parsed structured response", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const structuredResponse = {
        answer: "El paciente esta estable.",
        citations: [{ contextIndex: 0, quote: "Patient is stable" }],
        confidence: "high",
      };
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(structuredResponse) } }],
      });

      const { answerPatientQuestion } = await freshImport();
      const context = [
        {
          type: "note",
          content: "Patient is stable and recovering well",
          timestamp: new Date("2025-01-15"),
        },
      ];
      const result = await answerPatientQuestion("How is the patient?", context);

      expect(result).toEqual({
        answer: "El paciente esta estable.",
        citations: [{ contextIndex: 0, quote: "Patient is stable" }],
        confidence: "high",
      });

      const callArgs = mockCreate.mock.calls[0][0];
      expect(callArgs.response_format).toEqual({
        type: "json_schema",
        json_schema: expect.objectContaining({ name: "patient_answer" }),
      });
    });

    it("validates citations - filters invalid contextIndex", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const structuredResponse = {
        answer: "Respuesta",
        citations: [
          { contextIndex: 0, quote: "stable" },
          { contextIndex: 5, quote: "invalid index" },
          { contextIndex: -1, quote: "negative index" },
        ],
        confidence: "partial",
      };
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(structuredResponse) } }],
      });

      const { answerPatientQuestion } = await freshImport();
      const result = await answerPatientQuestion("Question?", [
        { type: "note", content: "Patient is stable", timestamp: new Date("2025-01-15") },
      ]);

      expect(result!.citations).toHaveLength(1);
      expect(result!.citations[0].contextIndex).toBe(0);
    });

    it("validates citations - filters quotes not in context", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const structuredResponse = {
        answer: "Respuesta",
        citations: [
          { contextIndex: 0, quote: "stable" },
          { contextIndex: 0, quote: "this text does not exist in context" },
        ],
        confidence: "partial",
      };
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(structuredResponse) } }],
      });

      const { answerPatientQuestion } = await freshImport();
      const result = await answerPatientQuestion("Question?", [
        {
          type: "note",
          content: "Patient is stable and recovering",
          timestamp: new Date("2025-01-15"),
        },
      ]);

      expect(result!.citations).toHaveLength(1);
      expect(result!.citations[0].quote).toBe("stable");
    });

    it("validates citations - case insensitive quote matching", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const structuredResponse = {
        answer: "Respuesta",
        citations: [{ contextIndex: 0, quote: "STABLE" }],
        confidence: "high",
      };
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(structuredResponse) } }],
      });

      const { answerPatientQuestion } = await freshImport();
      const result = await answerPatientQuestion("Question?", [
        { type: "note", content: "Patient is stable", timestamp: new Date("2025-01-15") },
      ]);

      expect(result!.citations).toHaveLength(1);
    });

    it("returns null on API error", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockCreate.mockRejectedValueOnce(new Error("API error"));

      const { answerPatientQuestion } = await freshImport();
      const result = await answerPatientQuestion("Question?", [
        { type: "note", content: "Patient is stable", timestamp: new Date("2025-01-15") },
      ]);
      expect(result).toBeNull();
      expect(consoleSpy).toHaveBeenCalledWith("OpenAI structured output error:", expect.any(Error));
      consoleSpy.mockRestore();
    });

    it("returns null when no content", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: null } }],
      });

      const { answerPatientQuestion } = await freshImport();
      const result = await answerPatientQuestion("Question?", [
        { type: "note", content: "Some content", timestamp: new Date("2025-01-15") },
      ]);
      expect(result).toBeNull();
    });

    it("returns null when choices is empty", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({ choices: [] });

      const { answerPatientQuestion } = await freshImport();
      const result = await answerPatientQuestion("Question?", [
        { type: "note", content: "Some content", timestamp: new Date("2025-01-15") },
      ]);
      expect(result).toBeNull();
    });
  });

  describe("evaluateMcpActions", () => {
    const sampleTools = [
      {
        type: "function" as const,
        function: {
          name: "create_note",
          description: "Create a note",
          parameters: { type: "object", properties: { content: { type: "string" } } },
        },
      },
    ];

    function mockToolCallResponse(
      toolCalls: Array<{ type: string; function: { name: string; arguments: string } }>
    ) {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { tool_calls: toolCalls } }],
      });
    }

    it("returns empty array when no client", async () => {
      const { evaluateMcpActions } = await freshImport();
      const result = await evaluateMcpActions("create a note", "Patient info", sampleTools);
      expect(result).toEqual([]);
    });

    it("returns parsed actions from tool_calls", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockToolCallResponse([
        {
          type: "function",
          function: {
            name: "create_note",
            arguments: JSON.stringify({ content: "Patient ate lunch" }),
          },
        },
      ]);

      const { evaluateMcpActions } = await freshImport();
      const result = await evaluateMcpActions(
        "Anota que el paciente almorzó",
        "Patient context",
        sampleTools
      );

      expect(result).toHaveLength(1);
      expect(result[0].tool).toBe("create_note");
      expect(result[0].input).toEqual({ content: "Patient ate lunch" });
      expect(result[0].description).toBe('Crear nota: "Patient ate lunch..."');
      expect(result[0].reasoning).toContain("create_note");
    });

    it("returns empty when no tool_calls", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { tool_calls: null } }],
      });

      const { evaluateMcpActions } = await freshImport();
      const result = await evaluateMcpActions("hello", "context", sampleTools);
      expect(result).toEqual([]);
    });

    it("returns empty when tool_calls is empty array", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { tool_calls: [] } }],
      });

      const { evaluateMcpActions } = await freshImport();
      const result = await evaluateMcpActions("hello", "context", sampleTools);
      expect(result).toEqual([]);
    });

    it("returns empty on API error", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      mockCreate.mockRejectedValueOnce(new Error("Tool calling error"));

      const { evaluateMcpActions } = await freshImport();
      const result = await evaluateMcpActions("do something", "context", sampleTools);
      expect(result).toEqual([]);
      expect(consoleSpy).toHaveBeenCalledWith("OpenAI tool calling error:", expect.any(Error));
      consoleSpy.mockRestore();
    });

    it("filters tool_calls to only include function type", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockToolCallResponse([
        {
          type: "function",
          function: { name: "create_note", arguments: JSON.stringify({ content: "Test note" }) },
        },
        {
          type: "not_function",
          function: { name: "something_else", arguments: "{}" },
        },
      ]);

      const { evaluateMcpActions } = await freshImport();
      const result = await evaluateMcpActions("create note", "context", sampleTools);
      expect(result).toHaveLength(1);
      expect(result[0].tool).toBe("create_note");
    });

    it("returns empty when choices is empty", async () => {
      process.env.OPENAI_API_KEY = "test-key";
      mockCreate.mockResolvedValueOnce({ choices: [] });

      const { evaluateMcpActions } = await freshImport();
      const result = await evaluateMcpActions("hello", "context", sampleTools);
      expect(result).toEqual([]);
    });

    describe("getActionDescription", () => {
      it("handles create_note with long content (truncation)", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: {
              name: "create_note",
              arguments: JSON.stringify({
                content:
                  "A very long note that exceeds fifty characters for testing truncation behavior",
              }),
            },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("create note", "ctx", sampleTools);
        expect(result[0].description).toBe(
          'Crear nota: "A very long note that exceeds fifty characters for..."'
        );
      });

      it("handles create_note with missing content", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "create_note", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("create note", "ctx", sampleTools);
        expect(result[0].description).toBe('Crear nota: "..."');
      });

      it("handles log_round tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: {
              name: "log_round",
              arguments: JSON.stringify({ doctorName: "Dr. Garcia" }),
            },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("log round", "ctx", sampleTools);
        expect(result[0].description).toBe("Registrar ronda médica con Dr. Garcia");
      });

      it("handles log_round with missing doctorName", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "log_round", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("log round", "ctx", sampleTools);
        expect(result[0].description).toBe("Registrar ronda médica con doctor");
      });

      it("handles schedule_round tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: {
              name: "schedule_round",
              arguments: JSON.stringify({ doctorName: "Dr. Lopez" }),
            },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("schedule round", "ctx", sampleTools);
        expect(result[0].description).toBe("Programar ronda médica con Dr. Lopez");
      });

      it("handles record_vital_sign tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: {
              name: "record_vital_sign",
              arguments: JSON.stringify({ type: "temperature", value: 37.2, unit: "C" }),
            },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("record temp", "ctx", sampleTools);
        expect(result[0].description).toBe("Registrar signo vital: temperature = 37.2 C");
      });

      it("handles record_vital_sign without unit", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: {
              name: "record_vital_sign",
              arguments: JSON.stringify({ type: "temperature", value: 37.2 }),
            },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("record temp", "ctx", sampleTools);
        expect(result[0].description).toBe("Registrar signo vital: temperature = 37.2 ");
      });

      it("handles add_medication tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: {
              name: "add_medication",
              arguments: JSON.stringify({ name: "Ibuprofeno", dosage: "400mg" }),
            },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("add med", "ctx", sampleTools);
        expect(result[0].description).toBe("Agregar medicamento: Ibuprofeno 400mg");
      });

      it("handles log_visitor tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "log_visitor", arguments: JSON.stringify({ name: "Maria" }) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("log visitor", "ctx", sampleTools);
        expect(result[0].description).toBe("Registrar visitante: Maria");
      });

      it("handles add_question tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: {
              name: "add_question",
              arguments: JSON.stringify({
                content: "When will the patient be discharged from the hospital?",
              }),
            },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("add question", "ctx", sampleTools);
        expect(result[0].description).toBe(
          'Agregar pregunta: "When will the patient be discharged from the hospi..."'
        );
      });

      it("handles update_patient_info tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "update_patient_info", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("update patient", "ctx", sampleTools);
        expect(result[0].description).toBe("Actualizar información del paciente");
      });

      it("handles log_medication_given tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "log_medication_given", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("log medication", "ctx", sampleTools);
        expect(result[0].description).toBe("Registrar administración de medicamento");
      });

      it("handles mark_visitor_left tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "mark_visitor_left", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("mark visitor left", "ctx", sampleTools);
        expect(result[0].description).toBe("Marcar salida de visitante");
      });

      it("handles mark_question_asked tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "mark_question_asked", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("mark question", "ctx", sampleTools);
        expect(result[0].description).toBe("Marcar pregunta como realizada");
      });

      it("handles record_answer tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "record_answer", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("record answer", "ctx", sampleTools);
        expect(result[0].description).toBe("Registrar respuesta del doctor");
      });

      it("handles update_note tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "update_note", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("update note", "ctx", sampleTools);
        expect(result[0].description).toBe("Actualizar nota existente");
      });

      it("handles delete_note tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "delete_note", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("delete note", "ctx", sampleTools);
        expect(result[0].description).toBe("Eliminar nota");
      });

      it("handles update_round tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "update_round", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("update round", "ctx", sampleTools);
        expect(result[0].description).toBe("Actualizar ronda médica");
      });

      it("handles cancel_round tool", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "cancel_round", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("cancel round", "ctx", sampleTools);
        expect(result[0].description).toBe("Cancelar ronda médica");
      });

      it("handles schedule_round without doctorName (fallback)", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "schedule_round", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("schedule round", "ctx", sampleTools);
        expect(result[0].description).toBe("Programar ronda médica con doctor");
      });

      it("handles add_medication without name/dosage (fallback)", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "add_medication", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("add med", "ctx", sampleTools);
        expect(result[0].description).toBe("Agregar medicamento:  ");
      });

      it("handles log_visitor without name (fallback)", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "log_visitor", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("log visitor", "ctx", sampleTools);
        expect(result[0].description).toBe("Registrar visitante: ");
      });

      it("handles add_question without content (fallback)", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "add_question", arguments: JSON.stringify({}) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("add question", "ctx", sampleTools);
        expect(result[0].description).toBe('Agregar pregunta: "..."');
      });

      it("handles unknown tool name with fallback description", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: { name: "unknown_tool", arguments: JSON.stringify({ some: "data" }) },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("do something", "ctx", sampleTools);
        expect(result[0].description).toBe("Ejecutar unknown_tool");
      });

      it("handles multiple tool_calls in single response", async () => {
        process.env.OPENAI_API_KEY = "test-key";
        mockToolCallResponse([
          {
            type: "function",
            function: {
              name: "create_note",
              arguments: JSON.stringify({ content: "Note content" }),
            },
          },
          {
            type: "function",
            function: {
              name: "record_vital_sign",
              arguments: JSON.stringify({ type: "temp", value: 37.5, unit: "C" }),
            },
          },
        ]);

        const { evaluateMcpActions } = await freshImport();
        const result = await evaluateMcpActions("note and vitals", "ctx", sampleTools);
        expect(result).toHaveLength(2);
        expect(result[0].tool).toBe("create_note");
        expect(result[1].tool).toBe("record_vital_sign");
      });
    });
  });
});
