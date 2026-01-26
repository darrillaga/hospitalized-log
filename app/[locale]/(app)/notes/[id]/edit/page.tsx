"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useParams } from "next/navigation";
import { NoteForm } from "@/components/notes/note-form";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function EditNotePage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const locale = pathname.split("/")[1] ?? "es";
  const noteId = params.id as string;

  const [note, setNote] = useState<{ content: string; patientId: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchNote = async () => {
      try {
        const response = await fetch(`/api/notes/${noteId}`);
        if (response.ok) {
          const data = await response.json();
          setNote(data);
        } else {
          toast.error("Nota no encontrada");
          router.push(`/${locale}/notes`);
        }
      } catch {
        toast.error("Error al cargar la nota");
        router.push(`/${locale}/notes`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchNote();
  }, [noteId, locale, router]);

  const handleSubmit = async (data: { content: string; type: "TEXT" | "VOICE" }) => {
    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        toast.success("Nota actualizada exitosamente");
        router.push(`/${locale}/notes`);
        router.refresh();
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al actualizar la nota");
      }
    } catch (error) {
      toast.error("Error al actualizar la nota");
      throw error;
    }
  };

  const handleCancel = () => {
    router.push(`/${locale}/notes`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!note) {
    return null;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <NoteForm
        initialContent={note.content}
        patientId={note.patientId}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isEditing
      />
    </div>
  );
}
