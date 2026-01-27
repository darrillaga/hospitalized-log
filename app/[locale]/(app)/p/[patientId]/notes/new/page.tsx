"use client";

import { useRouter, usePathname } from "next/navigation";
import { NoteForm } from "@/components/notes/note-form";
import { toast } from "sonner";
import { useCurrentPatient } from "@/components/providers/patient-provider";

export default function PatientNewNotePage() {
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  // Get patientId from URL
  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  // Get patient from context for display (available if needed)
  useCurrentPatient();

  const handleSubmit = async (data: { content: string; type: "TEXT" | "VOICE" }) => {
    if (!patientId) {
      toast.error("No se pudo identificar al paciente");
      return;
    }

    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          patientId,
        }),
      });

      if (response.ok) {
        toast.success("Nota creada exitosamente");
        router.push(`/${locale}/p/${patientId}/notes`);
        router.refresh();
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al crear la nota");
      }
    } catch (error) {
      toast.error("Error al crear la nota");
      throw error;
    }
  };

  const handleCancel = () => {
    router.push(`/${locale}/p/${patientId}/notes`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <NoteForm patientId={patientId} onSubmit={handleSubmit} onCancel={handleCancel} />
    </div>
  );
}
