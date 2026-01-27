"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Camera, ImageIcon, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";

interface MedicationImageUploadProps {
  onImageUploaded: (url: string) => void;
  onImageRemoved: () => void;
  imageUrl: string | null;
  disabled?: boolean;
}

export function MedicationImageUpload({
  onImageUploaded,
  onImageRemoved,
  imageUrl,
  disabled,
}: MedicationImageUploadProps) {
  const t = useTranslations("Medications");
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset the input so the same file can be re-selected
    e.target.value = "";

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/medications/upload", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        onImageUploaded(data.url);
      } else {
        const error = await response.json();
        toast.error(error.error ?? t("uploadError"));
      }
    } catch {
      toast.error(t("uploadError"));
    } finally {
      setIsUploading(false);
    }
  };

  if (imageUrl) {
    return (
      <div className="relative inline-block">
        <div className="relative h-32 w-32 overflow-hidden rounded-lg border">
          <Image
            src={imageUrl}
            alt={t("uploadImage")}
            fill
            className="object-cover"
          />
        </div>
        <button
          type="button"
          onClick={onImageRemoved}
          disabled={disabled}
          className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isUploading}
      />

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => cameraInputRef.current?.click()}
        disabled={disabled || isUploading}
      >
        {isUploading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Camera className="mr-2 h-4 w-4" />
        )}
        {t("camera")}
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => galleryInputRef.current?.click()}
        disabled={disabled || isUploading}
      >
        {isUploading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <ImageIcon className="mr-2 h-4 w-4" />
        )}
        {t("gallery")}
      </Button>
    </div>
  );
}
