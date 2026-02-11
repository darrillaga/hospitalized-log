"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Bot,
  Send,
  Loader2,
  User,
  AlertCircle,
  AlertTriangle,
  Info,
  Check,
  X,
  Play,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useCurrentPatient } from "@/components/providers/patient-provider";
import { WhatsAppImportDialog } from "@/components/chat/whatsapp-import-dialog";

// --- Types ---

interface Citation {
  contextIndex: number;
  quote: string;
}

type ActionStatus = "pending" | "approved" | "rejected" | "executing" | "executed" | "failed";

interface ProposedAction {
  tool: string;
  input: Record<string, unknown>;
  description: string;
  reasoning: string;
  status: ActionStatus;
  result?: { success: boolean; data?: unknown; error?: string };
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  confidence?: "high" | "partial" | "insufficient";
  actions?: ProposedAction[];
  originalMessage?: string;
  timestamp: Date;
}

// --- Tool label mapping ---

const toolLabels: Record<string, string> = {
  get_patient_info: "Ver Info Paciente",
  update_patient_info: "Actualizar Info",
  list_notes: "Ver Notas",
  create_note: "Crear Nota",
  get_note: "Ver Nota",
  update_note: "Actualizar Nota",
  delete_note: "Eliminar Nota",
  list_rounds: "Ver Rondas",
  log_round: "Registrar Ronda",
  schedule_round: "Programar Ronda",
  update_round: "Actualizar Ronda",
  cancel_round: "Cancelar Ronda",
  list_medications: "Ver Medicamentos",
  add_medication: "Agregar Medicamento",
  log_medication_given: "Registrar Medicamento",
  record_vital_sign: "Registrar Signo Vital",
  list_vitals: "Ver Signos Vitales",
  log_visitor: "Registrar Visitante",
  mark_visitor_left: "Marcar Salida",
  list_questions: "Ver Preguntas",
  add_question: "Agregar Pregunta",
  mark_question_asked: "Marcar Pregunta",
  record_answer: "Registrar Respuesta",
};

function getToolLabel(name: string): string {
  return toolLabels[name] ?? name;
}

// --- Status badge helpers ---

function getStatusBadge(status: ActionStatus) {
  switch (status) {
    case "pending":
      return <Badge variant="outline">Pendiente</Badge>;
    case "approved":
      return (
        <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
          Aprobada
        </Badge>
      );
    case "rejected":
      return <Badge variant="secondary">Rechazada</Badge>;
    case "executing":
      return (
        <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          Ejecutando...
        </Badge>
      );
    case "executed":
      return (
        <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
          Ejecutada
        </Badge>
      );
    case "failed":
      return <Badge variant="destructive">Error</Badge>;
  }
}

// --- ActionCard Component ---

function ActionCard({
  action,
  index,
  onApprove,
  onReject,
}: {
  action: ProposedAction;
  index: number;
  onApprove: (index: number) => void;
  onReject: (index: number) => void;
}) {
  return (
    <Card className="border">
      <CardContent className="space-y-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="outline" className="text-xs font-medium">
            {getToolLabel(action.tool)}
          </Badge>
          {action.status !== "pending" && getStatusBadge(action.status)}
        </div>
        <p className="text-sm">{action.description}</p>
        <p className="text-xs text-muted-foreground">{action.reasoning}</p>

        {action.status === "pending" && (
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-green-500 text-xs text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950/30"
              onClick={() => onApprove(index)}
            >
              <Check className="mr-1 h-3 w-3" />
              Aprobar
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-red-500 text-xs text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
              onClick={() => onReject(index)}
            >
              <X className="mr-1 h-3 w-3" />
              Rechazar
            </Button>
          </div>
        )}

        {action.status === "executed" && action.result && (
          <div className="rounded bg-green-50 p-2 text-xs text-green-800 dark:bg-green-950/20 dark:text-green-300">
            Accion completada exitosamente.
          </div>
        )}

        {action.status === "failed" && action.result?.error && (
          <div className="rounded bg-red-50 p-2 text-xs text-red-800 dark:bg-red-950/20 dark:text-red-300">
            Error: {action.result.error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// --- Main Component ---

export default function PatientChatPage() {
  const t = useTranslations("Chat");
  const pathname = usePathname();

  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  const { patient } = useCurrentPatient();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // --- Action handlers ---

  const updateAction = useCallback(
    (messageId: string, actionIndex: number, update: Partial<ProposedAction>) => {
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== messageId || !msg.actions) return msg;
          const newActions = [...msg.actions];
          newActions[actionIndex] = { ...newActions[actionIndex]!, ...update };
          return { ...msg, actions: newActions };
        })
      );
    },
    []
  );

  const approveAction = useCallback(
    (messageId: string, actionIndex: number) => {
      updateAction(messageId, actionIndex, { status: "approved" });
    },
    [updateAction]
  );

  const rejectAction = useCallback(
    (messageId: string, actionIndex: number) => {
      updateAction(messageId, actionIndex, { status: "rejected" });
    },
    [updateAction]
  );

  const approveAll = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId || !msg.actions) return msg;
        const newActions = msg.actions.map((a) =>
          a.status === "pending" ? { ...a, status: "approved" as const } : a
        );
        return { ...msg, actions: newActions };
      })
    );
  }, []);

  const rejectAll = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId || !msg.actions) return msg;
        const newActions = msg.actions.map((a) =>
          a.status === "pending" ? { ...a, status: "rejected" as const } : a
        );
        return { ...msg, actions: newActions };
      })
    );
  }, []);

  const executeApproved = useCallback(
    async (messageId: string) => {
      const msg = messages.find((m) => m.id === messageId);
      if (!msg?.actions) return;

      const approvedActions = msg.actions
        .map((a, i) => ({ action: a, index: i }))
        .filter(({ action }) => action.status === "approved");

      if (approvedActions.length === 0) return;

      // Mark all approved as executing
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId || !m.actions) return m;
          const newActions = m.actions.map((a) =>
            a.status === "approved" ? { ...a, status: "executing" as const } : a
          );
          return { ...m, actions: newActions };
        })
      );

      try {
        const response = await fetch("/api/chat/actions/execute", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            patientId,
            actions: approvedActions.map(({ action }) => ({
              tool: action.tool,
              input: action.input,
            })),
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const results = data.results as Array<{
            tool: string;
            success: boolean;
            data?: unknown;
            error?: string;
          }>;

          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== messageId || !m.actions) return m;
              const newActions = [...m.actions];
              approvedActions.forEach(({ index }, resultIdx) => {
                const result = results[resultIdx];
                if (result) {
                  newActions[index] = {
                    ...newActions[index]!,
                    status: result.success ? "executed" : "failed",
                    result,
                  };
                }
              });
              return { ...m, actions: newActions };
            })
          );
        } else {
          // Mark all as failed
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== messageId || !m.actions) return m;
              const newActions = m.actions.map((a) =>
                a.status === "executing"
                  ? {
                      ...a,
                      status: "failed" as const,
                      result: { success: false, error: "Error de servidor" },
                    }
                  : a
              );
              return { ...m, actions: newActions };
            })
          );
          toast.error("Error al ejecutar las acciones");
        }
      } catch {
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== messageId || !m.actions) return m;
            const newActions = m.actions.map((a) =>
              a.status === "executing"
                ? {
                    ...a,
                    status: "failed" as const,
                    result: { success: false, error: "Error de conexion" },
                  }
                : a
            );
            return { ...m, actions: newActions };
          })
        );
        toast.error("Error de conexion");
      }
    },
    [messages, patientId]
  );

  const reprocess = useCallback(
    async (messageId: string) => {
      const msg = messages.find((m) => m.id === messageId);
      if (!msg?.actions || !msg.originalMessage) return;

      const failedOrRejected = msg.actions.filter(
        (a) => a.status === "rejected" || a.status === "failed"
      );
      if (failedOrRejected.length === 0) return;

      // Build exclusion list from successfully executed actions
      const excludeTools = msg.actions
        .filter((a) => a.status === "executed")
        .map((a) => `${a.tool}:${JSON.stringify(a.input)}`);

      setIsLoading(true);
      try {
        const response = await fetch("/api/chat/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            patientId,
            message: msg.originalMessage,
            excludeTools,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.actions && data.actions.length > 0) {
            const newActionsMessage: Message = {
              id: crypto.randomUUID(),
              role: "assistant",
              content: "He re-evaluado las acciones pendientes:",
              actions: data.actions.map(
                (a: {
                  tool: string;
                  input: Record<string, unknown>;
                  description: string;
                  reasoning: string;
                }) => ({
                  ...a,
                  status: "pending" as const,
                })
              ),
              originalMessage: msg.originalMessage,
              timestamp: new Date(),
            };
            setMessages((prev) => [...prev, newActionsMessage]);
          } else {
            toast.info("No se encontraron acciones adicionales para proponer.");
          }
        } else {
          toast.error("Error al reprocesar las acciones");
        }
      } catch {
        toast.error("Error de conexion");
      } finally {
        setIsLoading(false);
      }
    },
    [messages, patientId]
  );

  // --- Submit handler ---

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !patientId || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          question: userMessage.content,
        }),
      });

      if (response.ok) {
        const data = await response.json();

        if (data.type === "actions") {
          // Action response
          const actionsMessage: Message = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: "He identificado las siguientes acciones para tu solicitud:",
            actions: (
              data.actions as Array<{
                tool: string;
                input: Record<string, unknown>;
                description: string;
                reasoning: string;
              }>
            ).map((a) => ({
              ...a,
              status: "pending" as const,
            })),
            originalMessage: userMessage.content,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, actionsMessage]);
        } else {
          // Question/answer response
          const assistantMessage: Message = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: data.answer,
            citations: data.citations,
            confidence: data.confidence,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, assistantMessage]);
        }
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al procesar la pregunta");
        setMessages((prev) => prev.filter((m) => m.id !== userMessage.id));
        setInput(userMessage.content);
      }
    } catch {
      toast.error("Error de conexion");
      setMessages((prev) => prev.filter((m) => m.id !== userMessage.id));
      setInput(userMessage.content);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestedQuestions = [
    "Cuales son los medicamentos actuales?",
    "Como han estado los signos vitales?",
    "Cuando fue la ultima ronda medica?",
    "Quien ha visitado hoy?",
  ];

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Bot className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {patient ? `Pregunta sobre ${patient.name}` : "Asistente de cuidado"}
          </p>
        </div>
        {patientId && <WhatsAppImportDialog patientId={patientId} />}
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto py-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Bot className="h-16 w-16 text-muted-foreground/30" />
            <p className="mt-4 text-center text-muted-foreground">{t("emptyState")}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Prueba con alguna de estas preguntas:
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {suggestedQuestions.map((question) => (
                <Button
                  key={question}
                  variant="outline"
                  size="sm"
                  onClick={() => setInput(question)}
                  className="text-xs"
                >
                  {question}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {message.role === "assistant" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary">
                  <Bot className="h-4 w-4 text-primary-foreground" />
                </div>
              )}
              <div className="max-w-[85%] space-y-2">
                <Card
                  className={
                    message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  }
                >
                  <CardContent className="p-3">
                    <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                    {message.confidence === "insufficient" && (
                      <Alert variant="warning" className="mt-2 px-3 py-2">
                        <AlertTriangle className="h-3 w-3" />
                        <AlertDescription className="text-xs">
                          Informacion limitada — Esta respuesta puede no estar completamente
                          respaldada por los registros del paciente.
                        </AlertDescription>
                      </Alert>
                    )}
                    {message.confidence === "partial" && (
                      <Alert className="mt-2 px-3 py-2">
                        <Info className="h-3 w-3" />
                        <AlertDescription className="text-xs">
                          Informacion parcial — Parte de esta respuesta puede no estar completamente
                          respaldada.
                        </AlertDescription>
                      </Alert>
                    )}
                    {message.citations && message.citations.length > 0 && (
                      <div className="mt-2 border-t pt-2">
                        <p className="mb-1 text-xs opacity-70">Fuentes:</p>
                        <div className="space-y-1">
                          {message.citations.map((citation, i) => (
                            <blockquote
                              key={i}
                              className="border-l-2 border-muted-foreground/30 pl-2 text-xs italic opacity-70"
                            >
                              &ldquo;{citation.quote}&rdquo;
                            </blockquote>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Action cards */}
                {message.actions && message.actions.length > 0 && (
                  <div className="space-y-2">
                    {message.actions.map((action, i) => (
                      <ActionCard
                        key={i}
                        action={action}
                        index={i}
                        onApprove={(idx) => approveAction(message.id, idx)}
                        onReject={(idx) => rejectAction(message.id, idx)}
                      />
                    ))}

                    {/* Batch controls */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {message.actions.some((a) => a.status === "pending") && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => approveAll(message.id)}
                          >
                            <Check className="mr-1 h-3 w-3" />
                            Aprobar Todas
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => rejectAll(message.id)}
                          >
                            <X className="mr-1 h-3 w-3" />
                            Rechazar Todas
                          </Button>
                        </>
                      )}
                      {message.actions.some((a) => a.status === "approved") &&
                        !message.actions.some((a) => a.status === "executing") && (
                          <Button
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => executeApproved(message.id)}
                          >
                            <Play className="mr-1 h-3 w-3" />
                            Ejecutar Aprobadas
                          </Button>
                        )}
                      {message.actions.every(
                        (a) =>
                          a.status === "executed" ||
                          a.status === "failed" ||
                          a.status === "rejected"
                      ) &&
                        message.actions.some(
                          (a) => a.status === "rejected" || a.status === "failed"
                        ) && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => reprocess(message.id)}
                            disabled={isLoading}
                          >
                            <RefreshCw className="mr-1 h-3 w-3" />
                            Reprocesar
                          </Button>
                        )}
                    </div>
                  </div>
                )}
              </div>
              {message.role === "user" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary">
              <Bot className="h-4 w-4 text-primary-foreground" />
            </div>
            <Card className="bg-muted">
              <CardContent className="flex items-center gap-2 p-3">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm text-muted-foreground">Pensando...</span>
              </CardContent>
            </Card>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Disclaimer */}
      <div className="flex items-center gap-2 border-t py-2 text-xs text-muted-foreground">
        <AlertCircle className="h-3 w-3" />
        <span>
          Las respuestas se basan en la informacion registrada. Siempre consulta con el equipo
          medico.
        </span>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2 border-t pt-4">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("placeholder")}
          disabled={isLoading || !patientId}
          className="flex-1"
        />
        <Button type="submit" disabled={!input.trim() || isLoading || !patientId}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </div>
  );
}
