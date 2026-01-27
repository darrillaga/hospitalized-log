"use client";

import { useEffect, useState, useRef } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Bot, Send, Loader2, User, AlertCircle, AlertTriangle, Info } from "lucide-react";
import { toast } from "sonner";
import { useCurrentPatient } from "@/components/providers/patient-provider";

interface Citation {
  contextIndex: number;
  quote: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  confidence?: "high" | "partial" | "insufficient";
  timestamp: Date;
}

export default function PatientChatPage() {
  const t = useTranslations("Chat");
  const pathname = usePathname();

  // Get patientId from URL
  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  // Get patient from context
  const { patient } = useCurrentPatient();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer,
          citations: data.citations,
          confidence: data.confidence,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al procesar la pregunta");
        // Remove the user message if there was an error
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
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {patient ? `Pregunta sobre ${patient.name}` : "Asistente de cuidado"}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto py-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Bot className="h-16 w-16 text-muted-foreground/30" />
            <p className="mt-4 text-center text-muted-foreground">{t("emptyState")}</p>
            <p className="mt-2 text-sm text-muted-foreground">Prueba con alguna de estas preguntas:</p>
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
              <Card
                className={`max-w-[85%] ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <CardContent className="p-3">
                  <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                  {message.confidence === "insufficient" && (
                    <Alert variant="warning" className="mt-2 py-2 px-3">
                      <AlertTriangle className="h-3 w-3" />
                      <AlertDescription className="text-xs">
                        Informacion limitada — Esta respuesta puede no estar completamente respaldada por los registros del paciente.
                      </AlertDescription>
                    </Alert>
                  )}
                  {message.confidence === "partial" && (
                    <Alert className="mt-2 py-2 px-3">
                      <Info className="h-3 w-3" />
                      <AlertDescription className="text-xs">
                        Informacion parcial — Parte de esta respuesta puede no estar completamente respaldada.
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
          Las respuestas se basan en la informacion registrada. Siempre consulta con el equipo medico.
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
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </div>
  );
}
