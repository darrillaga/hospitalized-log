"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { NoteCard } from "@/components/notes/note-card";
import { Plus, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCurrentPatient } from "@/components/providers/patient-provider";

interface Note {
  id: string;
  content: string;
  type: "TEXT" | "VOICE";
  createdAt: string;
  author: {
    id: string;
    name: string | null;
    image: string | null;
  };
}

export default function PatientNotesPage() {
  const t = useTranslations("Notes");
  const tCommon = useTranslations("Common");
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  // Get patientId from URL
  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  const { patient } = useCurrentPatient();

  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchNotes = useCallback(async () => {
    if (!patientId) return;

    try {
      const response = await fetch(`/api/notes?patientId=${patientId}`);
      if (response.ok) {
        const data = await response.json();
        setNotes(data.notes ?? []);
      }
    } catch (error) {
      console.error("Failed to fetch notes:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const handleEdit = (id: string) => {
    router.push(`/${locale}/p/${patientId}/notes/${id}/edit`);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/notes/${deleteId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setNotes((prev) => prev.filter((note) => note.id !== deleteId));
        toast.success("Nota eliminada");
      } else {
        toast.error("Error al eliminar la nota");
      }
    } catch {
      toast.error("Error al eliminar la nota");
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  // Build patient-scoped href
  const getPatientHref = (path: string) => `/${locale}/p/${patientId}${path}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-muted-foreground">
            {patient ? `Notas de ${patient.name}` : "Registra observaciones y notas importantes"}
          </p>
        </div>
        <Button asChild>
          <Link href={getPatientHref("/notes/new")}>
            <Plus className="mr-2 h-4 w-4" />
            {t("addNote")}
          </Link>
        </Button>
      </div>

      {/* Notes List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : notes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-lg font-medium">{t("noNotes")}</p>
            <p className="text-sm text-muted-foreground">
              Comienza agregando tu primera nota sobre el paciente.
            </p>
            <Button asChild className="mt-4">
              <Link href={getPatientHref("/notes/new")}>
                <Plus className="mr-2 h-4 w-4" />
                {t("addNote")}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={handleEdit}
              onDelete={(id) => setDeleteId(id)}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteNote")}</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion no se puede deshacer. Estas seguro de que deseas eliminar esta nota?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{tCommon("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {tCommon("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
