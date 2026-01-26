"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  HelpCircle,
  Loader2,
  Trash2,
  MessageSquare,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { es } from "date-fns/locale";

type Priority = "LOW" | "MEDIUM" | "HIGH";
type Status = "PENDING" | "ASKED" | "ANSWERED";

interface Question {
  id: string;
  content: string;
  category: string | null;
  priority: Priority;
  status: Status;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  createdBy: {
    id: string;
    name: string | null;
    image: string | null;
  };
  answeredBy: {
    id: string;
    name: string | null;
  } | null;
}

const PRIORITY_CONFIG = {
  LOW: { label: "Baja", color: "secondary" as const, icon: Clock },
  MEDIUM: { label: "Media", color: "default" as const, icon: HelpCircle },
  HIGH: { label: "Alta", color: "destructive" as const, icon: AlertTriangle },
};

export default function QuestionsPage() {
  const t = useTranslations("Questions");
  const tCommon = useTranslations("Common");

  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [answeringQuestion, setAnsweringQuestion] = useState<Question | null>(null);

  // Form state
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [answer, setAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function getPatient() {
      try {
        const response = await fetch("/api/patient");
        if (response.ok) {
          const data = await response.json();
          if (data.patient) {
            setPatientId(data.patient.id);
          }
        }
      } catch (error) {
        console.error("Failed to get patient:", error);
      }
    }
    getPatient();
  }, []);

  const fetchQuestions = useCallback(async () => {
    if (!patientId) return;

    try {
      const response = await fetch(`/api/questions?patientId=${patientId}`);
      if (response.ok) {
        const data = await response.json();
        setQuestions(data.questions ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch questions:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) {
      fetchQuestions();
    }
  }, [patientId, fetchQuestions]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !content.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          content: content.trim(),
          priority,
        }),
      });

      if (response.ok) {
        const question = await response.json();
        setQuestions((prev) => [question, ...prev]);
        setShowAddForm(false);
        setContent("");
        setPriority("MEDIUM");
        toast.success("Pregunta agregada");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al agregar pregunta");
      }
    } catch {
      toast.error("Error al agregar pregunta");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkAsAsked = async (questionId: string) => {
    try {
      const response = await fetch(`/api/questions/${questionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ASKED" }),
      });

      if (response.ok) {
        const question = await response.json();
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? question : q))
        );
        toast.success("Marcada como preguntada");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al actualizar");
      }
    } catch {
      toast.error("Error al actualizar");
    }
  };

  const handleAddAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answeringQuestion || !answer.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/questions/${answeringQuestion.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "ANSWERED",
          answer: answer.trim(),
        }),
      });

      if (response.ok) {
        const question = await response.json();
        setQuestions((prev) =>
          prev.map((q) => (q.id === question.id ? question : q))
        );
        setAnsweringQuestion(null);
        setAnswer("");
        toast.success("Respuesta guardada");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al guardar respuesta");
      }
    } catch {
      toast.error("Error al guardar respuesta");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/questions/${deleteId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setQuestions((prev) => prev.filter((q) => q.id !== deleteId));
        toast.success("Pregunta eliminada");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al eliminar");
      }
    } catch {
      toast.error("Error al eliminar");
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const pendingQuestions = questions.filter((q) => q.status === "PENDING");
  const askedQuestions = questions.filter((q) => q.status === "ASKED");
  const answeredQuestions = questions.filter((q) => q.status === "ANSWERED");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <HelpCircle className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("title")}</h1>
            <p className="text-muted-foreground">
              {pendingQuestions.length} {t("pending").toLowerCase()}
            </p>
          </div>
        </div>
        <Button onClick={() => setShowAddForm(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t("addQuestion")}
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pending" className="gap-2">
            <Clock className="h-4 w-4" />
            <span className="hidden sm:inline">{t("pending")}</span>
            <Badge variant="secondary" className="ml-1">
              {pendingQuestions.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="asked" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">{t("asked")}</span>
            <Badge variant="secondary" className="ml-1">
              {askedQuestions.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="answered" className="gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span className="hidden sm:inline">{t("answered")}</span>
            <Badge variant="secondary" className="ml-1">
              {answeredQuestions.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <TabsContent value="pending" className="space-y-4">
              {pendingQuestions.length === 0 ? (
                <EmptyState
                  message={t("noQuestions")}
                  onAdd={() => setShowAddForm(true)}
                  addLabel={t("addQuestion")}
                />
              ) : (
                pendingQuestions.map((question) => (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    onMarkAsAsked={() => handleMarkAsAsked(question.id)}
                    onAddAnswer={() => setAnsweringQuestion(question)}
                    onDelete={() => setDeleteId(question.id)}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="asked" className="space-y-4">
              {askedQuestions.length === 0 ? (
                <EmptyState message="No hay preguntas por responder" />
              ) : (
                askedQuestions.map((question) => (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    onAddAnswer={() => setAnsweringQuestion(question)}
                    onDelete={() => setDeleteId(question.id)}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="answered" className="space-y-4">
              {answeredQuestions.length === 0 ? (
                <EmptyState message="No hay preguntas respondidas" />
              ) : (
                answeredQuestions.map((question) => (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    onDelete={() => setDeleteId(question.id)}
                  />
                ))
              )}
            </TabsContent>
          </>
        )}
      </Tabs>

      {/* Add Question Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent>
          <form onSubmit={handleAdd}>
            <DialogHeader>
              <DialogTitle>{t("addQuestion")}</DialogTitle>
              <DialogDescription>
                Escribe una pregunta para hacerle al médico
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="content">Pregunta *</Label>
                <Textarea
                  id="content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="¿Cuál es el pronóstico...?"
                  className="min-h-[100px]"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t("priority")}</Label>
                <Select
                  value={priority}
                  onValueChange={(v) => setPriority(v as Priority)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">{t("priorityLow")}</SelectItem>
                    <SelectItem value="MEDIUM">{t("priorityMedium")}</SelectItem>
                    <SelectItem value="HIGH">{t("priorityHigh")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddForm(false)}
                disabled={isSubmitting}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" disabled={!content.trim() || isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {tCommon("save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Answer Dialog */}
      <Dialog
        open={!!answeringQuestion}
        onOpenChange={() => setAnsweringQuestion(null)}
      >
        <DialogContent>
          <form onSubmit={handleAddAnswer}>
            <DialogHeader>
              <DialogTitle>{t("addAnswer")}</DialogTitle>
              <DialogDescription>
                {answeringQuestion?.content}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="answer">Respuesta *</Label>
                <Textarea
                  id="answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="El médico dijo que..."
                  className="min-h-[120px]"
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAnsweringQuestion(null)}
                disabled={isSubmitting}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" disabled={!answer.trim() || isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {tCommon("save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteQuestion")}</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas eliminar esta pregunta?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {tCommon("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {tCommon("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EmptyState({
  message,
  onAdd,
  addLabel,
}: {
  message: string;
  onAdd?: () => void;
  addLabel?: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-12">
        <HelpCircle className="h-12 w-12 text-muted-foreground/50" />
        <p className="mt-4 text-center text-muted-foreground">{message}</p>
        {onAdd && addLabel && (
          <Button variant="outline" className="mt-4" onClick={onAdd}>
            <Plus className="mr-2 h-4 w-4" />
            {addLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function QuestionCard({
  question,
  onMarkAsAsked,
  onAddAnswer,
  onDelete,
}: {
  question: Question;
  onMarkAsAsked?: () => void;
  onAddAnswer?: () => void;
  onDelete: () => void;
}) {
  const priorityConfig = PRIORITY_CONFIG[question.priority];
  const PriorityIcon = priorityConfig.icon;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <CardTitle className="text-base">{question.content}</CardTitle>
            <CardDescription className="mt-1 flex items-center gap-2">
              <Badge variant={priorityConfig.color} className="gap-1">
                <PriorityIcon className="h-3 w-3" />
                {priorityConfig.label}
              </Badge>
              <span className="text-xs">
                {format(new Date(question.createdAt), "d MMM", { locale: es })}
              </span>
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {question.answer && (
          <div className="rounded-lg bg-muted p-3">
            <p className="text-sm font-medium">Respuesta:</p>
            <p className="text-sm text-muted-foreground">{question.answer}</p>
            {question.answeredAt && (
              <p className="mt-1 text-xs text-muted-foreground">
                {format(new Date(question.answeredAt), "d MMM yyyy, HH:mm", {
                  locale: es,
                })}
              </p>
            )}
          </div>
        )}

        {question.status === "PENDING" && (
          <div className="flex gap-2">
            {onMarkAsAsked && (
              <Button variant="outline" size="sm" onClick={onMarkAsAsked}>
                <MessageSquare className="mr-2 h-4 w-4" />
                Ya la pregunté
              </Button>
            )}
          </div>
        )}

        {question.status === "ASKED" && onAddAnswer && (
          <Button variant="outline" size="sm" onClick={onAddAnswer}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Agregar respuesta
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
