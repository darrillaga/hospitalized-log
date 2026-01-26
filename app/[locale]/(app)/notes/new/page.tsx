"use client";

import { useRouter, usePathname } from "next/navigation";
import { NoteForm } from "@/components/notes/note-form";
import { toast } from "sonner";

// Temporary: We'll get the actual patient ID from context/state in a real app
const TEMP_PATIENT_ID = "temp-patient-id";

export default function NewNotePage() {
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  const handleSubmit = async (data: { content: string; type: "TEXT" | "VOICE" }) => {
    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          patientId: TEMP_PATIENT_ID,
        }),
      });

      if (response.ok) {
        toast.success("Nota creada exitosamente");
        router.push(`/${locale}/notes`);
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
    router.push(`/${locale}/notes`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <NoteForm patientId={TEMP_PATIENT_ID} onSubmit={handleSubmit} onCancel={handleCancel} />
    </div>
  );
}
