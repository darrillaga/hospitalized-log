import OpenAI from "openai";

export interface StructuredAnswerResponse {
  answer: string;
  citations: Array<{ contextIndex: number; quote: string }>;
  confidence: "high" | "partial" | "insufficient";
}

let openaiClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  return openaiClient;
}

export async function generateChatCompletion(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  options?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
  }
): Promise<string | null> {
  const client = getOpenAIClient();
  if (!client) {
    return null;
  }

  try {
    const response = await client.chat.completions.create({
      model: options?.model ?? "gpt-4o-mini",
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 1000,
    });

    return response.choices[0]?.message?.content ?? null;
  } catch (error) {
    console.error("OpenAI API error:", error);
    return null;
  }
}

export interface MedicationAnalysisResult {
  identified: {
    name: string;
    dosageForm: string;
    strength: string;
    manufacturer: string;
  };
  suggestions: {
    name: string;
    dosage: string;
    frequency: string;
  };
  interactions: Array<{
    medicationName: string;
    severity: "low" | "moderate" | "severe";
    description: string;
  }>;
  warnings: string[];
  confidence: "high" | "medium" | "low";
  rawDescription: string;
}

export async function analyzeMedicationImage(
  imageUrl: string,
  existingMedications: Array<{ name: string; dosage: string }>
): Promise<MedicationAnalysisResult | null> {
  const client = getOpenAIClient();
  if (!client) {
    return null;
  }

  const existingMedsText =
    existingMedications.length > 0
      ? existingMedications.map((m) => `- ${m.name} (${m.dosage})`).join("\n")
      : "No hay medicamentos registrados actualmente.";

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Eres un farmacéutico experto que analiza imágenes de medicamentos. Tu tarea es:
1. Identificar el medicamento en la imagen (nombre, forma farmacéutica, concentración, fabricante)
2. Sugerir valores para un formulario de registro (nombre, dosis, frecuencia)
3. Verificar posibles interacciones con los medicamentos actuales del paciente
4. Alertar sobre precauciones importantes

Medicamentos actuales del paciente:
${existingMedsText}

IMPORTANTE:
- Responde SIEMPRE en español
- Sé preciso y conservador en tus identificaciones
- Si no puedes identificar el medicamento con certeza, indica baja confianza
- Responde ÚNICAMENTE con un JSON válido, sin texto adicional ni markdown

Formato de respuesta JSON:
{
  "identified": {
    "name": "nombre del medicamento",
    "dosageForm": "forma farmacéutica (tableta, cápsula, jarabe, etc.)",
    "strength": "concentración (ej: 500mg)",
    "manufacturer": "fabricante si es visible, o 'No identificado'"
  },
  "suggestions": {
    "name": "nombre sugerido para el formulario",
    "dosage": "dosis sugerida (ej: 500mg)",
    "frequency": "frecuencia sugerida (ej: Cada 8 horas)"
  },
  "interactions": [
    {
      "medicationName": "nombre del medicamento con el que interactúa",
      "severity": "low|moderate|severe",
      "description": "descripción breve de la interacción"
    }
  ],
  "warnings": ["advertencia 1", "advertencia 2"],
  "confidence": "high|medium|low",
  "rawDescription": "descripción general del medicamento identificado"
}`,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analiza esta imagen de medicamento e identifica el medicamento, sugiere valores para el formulario y verifica interacciones con los medicamentos actuales del paciente.",
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
                detail: "high",
              },
            },
          ],
        },
      ],
      temperature: 0.2,
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as MedicationAnalysisResult;
    return parsed;
  } catch (error) {
    console.error("Medication image analysis error:", error);
    return null;
  }
}

export async function extractQuestionsFromNotes(
  notes: Array<{ content: string; createdAt: Date }>
): Promise<string[]> {
  if (notes.length === 0) return [];

  const notesText = notes
    .map((n) => `[${n.createdAt.toLocaleDateString("es")}] ${n.content}`)
    .join("\n\n");

  const prompt = `Analiza las siguientes notas de un paciente hospitalizado y extrae preguntas importantes que la familia debería hacerle al médico. Las preguntas deben ser específicas, relevantes y basadas en la información de las notas.

Notas:
${notesText}

Genera entre 1 y 5 preguntas importantes en español. Responde solo con las preguntas, una por línea, sin números ni viñetas.`;

  const response = await generateChatCompletion([
    {
      role: "system",
      content:
        "Eres un asistente médico que ayuda a familias de pacientes hospitalizados a formular preguntas importantes para los médicos. Responde siempre en español.",
    },
    { role: "user", content: prompt },
  ]);

  if (!response) return [];

  return response
    .split("\n")
    .map((q) => q.trim())
    .filter((q) => q.length > 0 && q.endsWith("?"));
}

export async function generateDailyRecap(
  events: Array<{
    type: string;
    title: string;
    description: string;
    timestamp: Date;
  }>
): Promise<string | null> {
  if (events.length === 0) return null;

  const eventsText = events
    .map(
      (e) =>
        `[${e.timestamp.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}] ${e.type}: ${e.title} - ${e.description}`
    )
    .join("\n");

  const prompt = `Genera un resumen diario conciso de las siguientes actividades relacionadas con el cuidado de un paciente hospitalizado. El resumen debe ser claro, organizado y útil para la familia.

Eventos del día:
${eventsText}

Genera un resumen en español con las siguientes secciones si aplican:
1. Resumen general (2-3 oraciones)
2. Puntos destacados
3. Signos vitales registrados (si hay)
4. Medicamentos administrados (si hay)
5. Visitas (si hay)
6. Próximos pasos o pendientes`;

  return generateChatCompletion([
    {
      role: "system",
      content:
        "Eres un asistente que ayuda a familias de pacientes hospitalizados a mantenerse informados sobre el cuidado de su ser querido. Genera resúmenes claros y concisos en español.",
    },
    { role: "user", content: prompt },
  ]);
}

const answerJsonSchema = {
  name: "patient_answer",
  strict: true,
  schema: {
    type: "object" as const,
    properties: {
      answer: {
        type: "string" as const,
        description: "La respuesta a la pregunta del usuario en español",
      },
      citations: {
        type: "array" as const,
        items: {
          type: "object" as const,
          properties: {
            contextIndex: {
              type: "number" as const,
              description: "Índice del contexto referenciado (basado en 0)",
            },
            quote: {
              type: "string" as const,
              description: "Cita textual corta del contexto que respalda la respuesta",
            },
          },
          required: ["contextIndex", "quote"] as const,
          additionalProperties: false,
        },
        description: "Citas del contexto proporcionado que respaldan la respuesta",
      },
      confidence: {
        type: "string" as const,
        enum: ["high", "partial", "insufficient"],
        description:
          "Nivel de confianza: high = completamente respaldada, partial = parcialmente respaldada, insufficient = información insuficiente",
      },
    },
    required: ["answer", "citations", "confidence"] as const,
    additionalProperties: false,
  },
};

export async function answerPatientQuestion(
  question: string,
  context: Array<{
    type: string;
    content: string;
    timestamp: Date;
  }>
): Promise<StructuredAnswerResponse | null> {
  if (context.length === 0) {
    return {
      answer:
        "No tengo suficiente información registrada para responder esta pregunta. Te sugiero agregar más notas o información sobre el paciente.",
      citations: [],
      confidence: "insufficient",
    };
  }

  const numberedContext = context
    .map(
      (c, i) =>
        `[${i}] [${c.timestamp.toLocaleDateString("es")} ${c.timestamp.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}] ${c.type}: ${c.content}`
    )
    .join("\n\n");

  const prompt = `Basándote ÚNICAMENTE en la siguiente información registrada sobre el paciente, responde la pregunta. Si la información no es suficiente para responder, indica claramente que no tienes esa información.

Información disponible (cada entrada tiene un índice [N]):
${numberedContext}

Pregunta: ${question}

IMPORTANTE:
- Solo usa información que esté explícitamente en los registros
- No inventes ni asumas información médica
- Si no hay información suficiente, dilo claramente
- Responde en español de forma clara y concisa
- En citations, usa contextIndex para referenciar las entradas por su índice [N]
- En citations, usa quote con una cita textual corta del contexto original
- No uses conocimiento médico general
- No hagas diagnósticos, pronósticos ni recomendaciones
- Si no hay información suficiente, sugiere consultar con el equipo médico`;

  const client = getOpenAIClient();
  if (!client) return null;

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Eres un asistente que ayuda a familias de pacientes hospitalizados. Solo respondes basándote en la información registrada, nunca inventas información médica. Si no tienes información suficiente, lo indicas claramente. Siempre respondes en español.

REGLAS ESTRICTAS:
- No uses conocimiento médico general. Solo reporta lo que está en los datos.
- No hagas diagnósticos, pronósticos ni recomendaciones médicas.
- Si te preguntan algo que requiere opinión médica, sugiere consultar con el equipo médico.
- Nunca extrapoles, interpretes resultados clínicos, ni sugieras tratamientos.
- Si un dato parece alarmante, reportalo sin interpretarlo y sugiere hablar con el médico.`,
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 1000,
      response_format: {
        type: "json_schema",
        json_schema: answerJsonSchema,
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return null;

    const parsed: StructuredAnswerResponse = JSON.parse(content);

    // Validate citations: check that contextIndex is valid and quote exists in context
    const validatedCitations = parsed.citations.filter((citation) => {
      if (citation.contextIndex < 0 || citation.contextIndex >= context.length) {
        return false;
      }
      const entry = context[citation.contextIndex]!;
      return entry.content.toLowerCase().includes(citation.quote.toLowerCase());
    });

    return {
      answer: parsed.answer,
      citations: validatedCitations,
      confidence: parsed.confidence,
    };
  } catch (error) {
    console.error("OpenAI structured output error:", error);
    return null;
  }
}

export interface ProposedAction {
  tool: string;
  input: Record<string, unknown>;
  description: string;
  reasoning: string;
}

/**
 * Use OpenAI function calling to evaluate which MCP tools should be called
 * for a user's action request.
 */
export async function evaluateMcpActions(
  message: string,
  patientContext: string,
  tools: Array<{
    type: "function";
    function: { name: string; description: string; parameters: Record<string, unknown> };
  }>
): Promise<ProposedAction[]> {
  const client = getOpenAIClient();
  if (!client) return [];

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Eres un asistente que ayuda a familias de pacientes hospitalizados a realizar acciones sobre los datos del paciente. Analiza el mensaje del usuario y propone las herramientas necesarias para cumplir su solicitud.

Contexto del paciente:
${patientContext}

REGLAS:
- Solo propón acciones que estén claramente respaldadas por el mensaje del usuario.
- No inventes datos que el usuario no haya mencionado.
- Si el usuario menciona una acción específica, usa la herramienta más apropiada.
- Si no estás seguro, no propongas la acción.`,
        },
        { role: "user", content: message },
      ],
      tools,
      tool_choice: "auto",
      temperature: 0.1,
      max_tokens: 2000,
    });

    const toolCalls = response.choices[0]?.message?.tool_calls;
    if (!toolCalls || toolCalls.length === 0) return [];

    return toolCalls
      .filter((tc): tc is Extract<typeof tc, { type: "function" }> => tc.type === "function")
      .map((tc) => {
        const parsedInput = JSON.parse(tc.function.arguments) as Record<string, unknown>;
        return {
          tool: tc.function.name,
          input: parsedInput,
          description: getActionDescription(tc.function.name, parsedInput),
          reasoning: `El usuario solicitó una acción que corresponde a ${tc.function.name}.`,
        };
      });
  } catch (error) {
    console.error("OpenAI tool calling error:", error);
    return [];
  }
}

function getActionDescription(toolName: string, input: Record<string, unknown>): string {
  const descriptions: Record<string, (input: Record<string, unknown>) => string> = {
    create_note: (i) => `Crear nota: "${String(i.content ?? "").slice(0, 50)}..."`,
    log_round: (i) => `Registrar ronda médica con ${i.doctorName ?? "doctor"}`,
    schedule_round: (i) => `Programar ronda médica con ${i.doctorName ?? "doctor"}`,
    record_vital_sign: (i) => `Registrar signo vital: ${i.type} = ${i.value} ${i.unit ?? ""}`,
    add_medication: (i) => `Agregar medicamento: ${i.name ?? ""} ${i.dosage ?? ""}`,
    log_visitor: (i) => `Registrar visitante: ${i.name ?? ""}`,
    add_question: (i) => `Agregar pregunta: "${String(i.content ?? "").slice(0, 50)}..."`,
    update_patient_info: () => "Actualizar información del paciente",
    log_medication_given: () => "Registrar administración de medicamento",
    mark_visitor_left: () => "Marcar salida de visitante",
    mark_question_asked: () => "Marcar pregunta como realizada",
    record_answer: () => "Registrar respuesta del doctor",
    update_note: () => "Actualizar nota existente",
    delete_note: () => "Eliminar nota",
    update_round: () => "Actualizar ronda médica",
    cancel_round: () => "Cancelar ronda médica",
  };

  const descFn = descriptions[toolName];
  if (descFn) return descFn(input);
  return `Ejecutar ${toolName}`;
}
